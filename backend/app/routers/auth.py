import re
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field, EmailStr

from app.core.database import get_db
from app.core.security import (
    verify_password,
    get_password_hash,
    validate_password_strength,
    create_access_token,
    create_refresh_token,
    decode_token,
    revoke_token,
)
from app.core.dependencies import get_current_recruiter, is_admin_email, sync_recruiter_admin_role
from app.models.models import Recruiter, AuditLog, OTP, RevokedToken
from app.schemas.schemas import (
    RecruiterRegister,
    RecruiterLogin,
    Token,
)
from app.services.email_service import send_resend_otp_email, send_faq_inquiry_email
from slowapi import Limiter
from slowapi.util import get_remote_address

router = APIRouter(prefix="/api/auth", tags=["Authentication"])
limiter = Limiter(key_func=get_remote_address)

class ProfileUpdate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: Optional[EmailStr] = None
    company: Optional[str] = Field(default="Recruitment Agency", max_length=100)
    phone: Optional[str] = Field(default="", max_length=30)
    job_title: Optional[str] = Field(default="", max_length=100)
    location: Optional[str] = Field(default="", max_length=120)
    linkedin: Optional[str] = Field(default="", max_length=255)
    bio: Optional[str] = Field(default="", max_length=1000)


def _serialize_recruiter_profile(recruiter: Recruiter) -> dict:
    return {
        "id": recruiter.id,
        "recruiter_id": recruiter.id,
        "email": recruiter.email,
        "name": recruiter.name,
        "company": recruiter.company or "Recruitment Agency",
        "phone": recruiter.phone or "",
        "job_title": recruiter.job_title or "",
        "location": recruiter.location or "",
        "linkedin": recruiter.linkedin or "",
        "bio": recruiter.bio or "",
        "is_admin": recruiter.is_admin,
        "created_at": recruiter.created_at,
    }

class SendOTPRequest(BaseModel):
    email: EmailStr

class VerifyOTPRequest(BaseModel):
    email: EmailStr
    otp_code: str = Field(..., min_length=6, max_length=6)

class ResetPasswordOTPRequest(BaseModel):
    email: EmailStr
    otp_code: str = Field(..., min_length=6, max_length=6)
    new_password: str = Field(..., min_length=8)
    confirm_password: str = Field(..., min_length=8)

class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=8)
    confirm_password: str = Field(..., min_length=8)

class RefreshTokenRequest(BaseModel):
    refresh_token: str = Field(..., min_length=10)

class LogoutRequest(BaseModel):
    refresh_token: Optional[str] = None

def _persist_revoked_jti(db: Session, raw_token: str) -> None:
    """Persist token JTI into RevokedToken table and prune expired entries."""
    revoke_token(raw_token)
    payload = decode_token(raw_token) or {}
    if not payload:
        # decode_token returns None if already in local revoked_tokens; decode without local cache check via jose
        from jose import jwt as _jose_jwt, JWTError as _JWTError
        try:
            payload = _jose_jwt.decode(raw_token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        except _JWTError:
            payload = {}
    jti = payload.get("jti")
    if jti and not db.query(RevokedToken.id).filter(RevokedToken.jti == jti).first():
        exp_ts = payload.get("exp")
        exp_dt = datetime.fromtimestamp(exp_ts, tz=timezone.utc) if exp_ts else None
        db.add(RevokedToken(jti=jti, expires_at=exp_dt))
    # Prune expired revocations to prevent unbounded table growth
    db.query(RevokedToken).filter(
        RevokedToken.expires_at.isnot(None),
        RevokedToken.expires_at < datetime.now(timezone.utc),
    ).delete(synchronize_session=False)

@router.post("/register", response_model=dict, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
def register_recruiter(request: Request, data: RecruiterRegister, db: Session = Depends(get_db)):
    is_strong, pwd_msg = validate_password_strength(data.password)
    if not is_strong:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=pwd_msg)

    normalized_email = data.email.strip().lower()
    existing = db.query(Recruiter).filter(Recruiter.email == normalized_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Recruiter email already registered."
        )

    is_admin = is_admin_email(normalized_email)

    hashed_pw = get_password_hash(data.password)
    new_recruiter = Recruiter(
        name=data.name.strip(),
        email=normalized_email,
        company=(data.company or "Recruitment Agency").strip(),
        password_hash=hashed_pw,
        is_admin=is_admin
    )
    db.add(new_recruiter)
    db.commit()
    db.refresh(new_recruiter)

    audit = AuditLog(
        recruiter_id=new_recruiter.id,
        action="Recruiter Account Registered",
        ip_address=request.client.host if request.client else "127.0.0.1",
        user_agent=request.headers.get("user-agent", "")[:255]
    )
    db.add(audit)
    db.commit()

    return {"message": "Recruiter account created successfully. Please login."}

@router.post("/login", response_model=Token)
@limiter.limit("10/minute")
def login_recruiter(request: Request, data: RecruiterLogin, db: Session = Depends(get_db)):
    normalized_email = data.email.strip().lower()
    recruiter = db.query(Recruiter).filter(Recruiter.email == normalized_email).first()
    if not recruiter or not verify_password(data.password, recruiter.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    sync_recruiter_admin_role(recruiter, db)

    access_token = create_access_token(data={"sub": recruiter.id})
    refresh_token = create_refresh_token(data={"sub": recruiter.id})

    audit = AuditLog(
        recruiter_id=recruiter.id,
        action="Recruiter Logged In",
        ip_address=request.client.host if request.client else "127.0.0.1",
        user_agent=request.headers.get("user-agent", "")[:255]
    )
    db.add(audit)
    db.commit()

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        **_serialize_recruiter_profile(recruiter),
    }


import json
import secrets
import urllib.error
import urllib.parse
import urllib.request
from typing import Optional
from app.core.config import settings


class GoogleAuthRequest(BaseModel):
    code: Optional[str] = None
    credential: Optional[str] = None
    redirect_uri: Optional[str] = "postmessage"
    company: Optional[str] = Field(default=None, max_length=100)


def _google_http_json(
    url: str, data: Optional[bytes] = None, headers: Optional[dict] = None
) -> dict:
    """Perform an HTTPS JSON request against Google's OAuth endpoints."""
    req = urllib.request.Request(
        url,
        data=data,
        headers=headers or {},
        method="POST" if data is not None else "GET",
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Google authentication could not be verified. Please try again.",
        )
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to reach Google authentication service.",
        )


def _verify_google_claims(body: GoogleAuthRequest) -> dict:
    """Exchange a Google OAuth code or verify an ID token, returning verified profile claims."""
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google OAuth is not configured on this server.",
        )

    claims: dict = {}
    if body.code:
        if not settings.GOOGLE_CLIENT_SECRET:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Google OAuth client secret is not configured on this server.",
            )
        form_data = urllib.parse.urlencode(
            {
                "code": body.code.strip(),
                "client_id": settings.GOOGLE_CLIENT_ID,
                "client_secret": settings.GOOGLE_CLIENT_SECRET,
                "redirect_uri": (body.redirect_uri or "postmessage").strip(),
                "grant_type": "authorization_code",
            }
        ).encode("utf-8")
        token_payload = _google_http_json(
            "https://oauth2.googleapis.com/token",
            data=form_data,
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )
        id_token = token_payload.get("id_token")
        access_token = token_payload.get("access_token")
        if id_token:
            claims = _google_http_json(
                f"https://oauth2.googleapis.com/tokeninfo?id_token={urllib.parse.quote(id_token)}"
            )
            if claims.get("aud") != settings.GOOGLE_CLIENT_ID:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Google token audience mismatch.",
                )
        elif access_token:
            claims = _google_http_json(
                "https://www.googleapis.com/oauth2/v3/userinfo",
                headers={"Authorization": f"Bearer {access_token}"},
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Google token exchange did not return identity claims.",
            )
    elif body.credential:
        claims = _google_http_json(
            f"https://oauth2.googleapis.com/tokeninfo?id_token={urllib.parse.quote(body.credential.strip())}"
        )
        if claims.get("aud") != settings.GOOGLE_CLIENT_ID:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Google token audience mismatch.",
            )
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Google authorization code or credential is required.",
        )

    email = str(claims.get("email", "")).strip().lower()
    email_verified = str(claims.get("email_verified", "")).lower() in ("true", "1")
    if not email or not email_verified:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="A verified Google email address is required.",
        )

    display_name = str(claims.get("name") or email.split("@")[0]).strip()[:100]
    return {"email": email, "name": display_name}


@router.post("/google", response_model=Token)
@limiter.limit("20/minute")
def google_oauth_login(
    request: Request, body: GoogleAuthRequest, db: Session = Depends(get_db)
):
    """Authenticate or register a recruiter via verified Google OAuth credentials."""
    profile = _verify_google_claims(body)
    recruiter = (
        db.query(Recruiter).filter(Recruiter.email == profile["email"]).first()
    )

    if not recruiter:
        recruiter = Recruiter(
            name=profile["name"],
            email=profile["email"],
            company=(body.company or "Recruitment Agency").strip() or "Recruitment Agency",
            password_hash=get_password_hash(secrets.token_urlsafe(32)),
            is_admin=is_admin_email(profile["email"]),
        )
        db.add(recruiter)
        db.commit()
        db.refresh(recruiter)
        audit_action = "Recruiter Account Registered via Google"
    else:
        sync_recruiter_admin_role(recruiter, db)
        audit_action = "Recruiter Logged In via Google"

    access_token = create_access_token(data={"sub": recruiter.id})
    refresh_token = create_refresh_token(data={"sub": recruiter.id})

    db.add(
        AuditLog(
            recruiter_id=recruiter.id,
            action=audit_action,
            ip_address=request.client.host if request.client else "127.0.0.1",
            user_agent=request.headers.get("user-agent", "")[:255],
        )
    )
    db.commit()

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        **_serialize_recruiter_profile(recruiter),
    }


@router.post("/refresh")
@limiter.limit("20/minute")
def refresh_access_token(request: Request, body: RefreshTokenRequest, db: Session = Depends(get_db)):
    payload = decode_token(body.refresh_token)
    if not payload or payload.get("type") != "refresh":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired refresh token.")

    jti = payload.get("jti")
    if jti and db.query(RevokedToken.id).filter(RevokedToken.jti == jti).first():
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token has been revoked.")

    recruiter_id = payload.get("sub")
    recruiter = db.query(Recruiter).filter(Recruiter.id == recruiter_id).first()
    if not recruiter:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Account not found.")

    # Rotate refresh token: revoke consumed refresh token JTI across all workers
    _persist_revoked_jti(db, body.refresh_token)
    new_access_token = create_access_token(data={"sub": recruiter.id})
    new_refresh_token = create_refresh_token(data={"sub": recruiter.id})
    db.commit()
    return {
        "access_token": new_access_token,
        "refresh_token": new_refresh_token,
        "token_type": "bearer",
    }

@router.post("/logout")
def logout_recruiter(
    request: Request,
    body: Optional[LogoutRequest] = None,
    recruiter: Recruiter = Depends(get_current_recruiter),
    db: Session = Depends(get_db)
):
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        raw_token = auth_header.split(" ", 1)[1].strip()
        _persist_revoked_jti(db, raw_token)
    if body and body.refresh_token:
        _persist_revoked_jti(db, body.refresh_token)
    db.add(AuditLog(
        recruiter_id=recruiter.id,
        action="Recruiter Signed Out",
        ip_address=(request.client.host if request.client else "127.0.0.1")[:50],
        user_agent=(request.headers.get("user-agent") or "")[:255],
    ))
    db.commit()

    return {"message": "Signed out successfully."}

@router.post("/send-otp")
@limiter.limit("3/minute")
def send_otp(request: Request, body: SendOTPRequest, db: Session = Depends(get_db)):
    normalized_email = body.email.strip().lower()
    recruiter = db.query(Recruiter).filter(Recruiter.email == normalized_email).first()

    if recruiter:
        db.query(OTP).filter(OTP.email == normalized_email, OTP.is_used == False).update({"is_used": True})
        db.commit()

        generated_code = str(secrets.randbelow(900000) + 100000)
        expiration = datetime.now(timezone.utc) + timedelta(minutes=10)

        new_otp = OTP(
            email=normalized_email,
            otp_code=generated_code,
            expires_at=expiration,
            is_used=False
        )
        db.add(new_otp)
        db.commit()

        delivery = send_resend_otp_email(normalized_email, generated_code)
        if settings.ENVIRONMENT == "production" and delivery.get("status") in ("logged_only", "smtp_failed"):
            new_otp.is_used = True
            db.add(AuditLog(
                recruiter_id=recruiter.id,
                action="OTP Delivery Failed",
                ip_address=(request.client.host if request.client else "127.0.0.1")[:50],
                user_agent=(request.headers.get("user-agent") or "")[:255],
            ))
            db.commit()
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Verification email service is currently unavailable. Please contact support.",
            )

    return {
        "message": "If an account exists for that email, a 6-digit verification code has been sent."
    }

@router.post("/verify-otp")
@limiter.limit("5/minute")
def verify_otp(request: Request, body: VerifyOTPRequest, db: Session = Depends(get_db)):
    normalized_email = body.email.strip().lower()
    otp_record = db.query(OTP).filter(
        OTP.email == normalized_email,
        OTP.otp_code == body.otp_code,
        OTP.is_used == False
    ).order_by(OTP.created_at.desc()).first()

    if not otp_record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired OTP code. Please check your email inbox."
        )

    now_utc = datetime.now(timezone.utc)
    record_expires = otp_record.expires_at
    if record_expires.tzinfo is None:
        record_expires = record_expires.replace(tzinfo=timezone.utc)

    if now_utc > record_expires:
        otp_record.is_used = True
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="OTP code has expired. Please request a new verification code."
        )

    return {"message": "OTP verification successful."}

@router.post("/change-password")
@limiter.limit("5/minute")
def change_password_simple(
    request: Request,
    body: ChangePasswordRequest,
    recruiter: Recruiter = Depends(get_current_recruiter),
    db: Session = Depends(get_db)
):
    if not verify_password(body.current_password, recruiter.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect current password."
        )

    if body.new_password != body.confirm_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password and confirm password do not match."
        )

    is_strong, pwd_msg = validate_password_strength(body.new_password)
    if not is_strong:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=pwd_msg)

    recruiter.password_hash = get_password_hash(body.new_password)
    db.add(AuditLog(
        recruiter_id=recruiter.id,
        action="Password Changed",
        ip_address=request.client.host if request.client else "127.0.0.1",
        user_agent=request.headers.get("user-agent", "")[:255]
    ))
    db.commit()

    return {"message": "Password changed successfully."}

@router.post("/reset-password-with-otp")
@limiter.limit("5/minute")
def reset_password_with_otp(request: Request, body: ResetPasswordOTPRequest, db: Session = Depends(get_db)):
    normalized_email = body.email.strip().lower()
    otp_record = db.query(OTP).filter(
        OTP.email == normalized_email,
        OTP.otp_code == body.otp_code,
        OTP.is_used == False
    ).order_by(OTP.created_at.desc()).first()

    if not otp_record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired OTP code."
        )

    now_utc = datetime.now(timezone.utc)
    record_expires = otp_record.expires_at
    if record_expires.tzinfo is None:
        record_expires = record_expires.replace(tzinfo=timezone.utc)

    if now_utc > record_expires:
        otp_record.is_used = True
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="OTP code has expired. Please request a new verification code."
        )

    if body.new_password != body.confirm_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Passwords do not match."
        )

    is_strong, pwd_msg = validate_password_strength(body.new_password)
    if not is_strong:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=pwd_msg)

    recruiter = db.query(Recruiter).filter(Recruiter.email == normalized_email).first()
    if not recruiter:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recruiter account not found."
        )

    recruiter.password_hash = get_password_hash(body.new_password)
    otp_record.is_used = True
    db.add(AuditLog(
        recruiter_id=recruiter.id,
        action="Password Reset via OTP",
        ip_address=request.client.host if request.client else "127.0.0.1",
        user_agent=request.headers.get("user-agent", "")[:255]
    ))
    db.commit()

    return {"message": "Password reset successfully. You can now login with your new password."}

@router.get("/me")
def get_current_user_profile(recruiter: Recruiter = Depends(get_current_recruiter)):
    return _serialize_recruiter_profile(recruiter)


def _apply_profile_update(
    request: Request,
    body: ProfileUpdate,
    recruiter: Recruiter,
    db: Session,
) -> dict:
    clean_name = body.name.strip()
    if len(clean_name) < 2:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Full name must be at least 2 characters.")

    clean_phone = (body.phone or "").strip()
    if clean_phone:
        digits = re.sub(r"\D", "", clean_phone)
        if not re.fullmatch(r"[+\d\s().\-]{7,30}", clean_phone) or len(digits) < 7 or len(digits) > 15:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Enter a valid mobile number (7-15 digits).")

    if body.email:
        new_email = body.email.strip().lower()
        if new_email != recruiter.email:
            existing = db.query(Recruiter).filter(
                Recruiter.email == new_email,
                Recruiter.id != recruiter.id,
            ).first()
            if existing:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Another account already uses this email address.",
                )
            recruiter.email = new_email
            recruiter.is_admin = is_admin_email(new_email)

    recruiter.name = clean_name[:100]
    recruiter.company = ((body.company or "").strip() or "Recruitment Agency")[:100]
    recruiter.phone = clean_phone[:30]
    recruiter.job_title = (body.job_title or "").strip()[:100]
    recruiter.location = (body.location or "").strip()[:120]
    recruiter.linkedin = (body.linkedin or "").strip()[:255]
    recruiter.bio = (body.bio or "").strip()[:1000]

    db.add(AuditLog(
        recruiter_id=recruiter.id,
        action="Profile Updated",
        ip_address=(request.client.host if request.client else "127.0.0.1")[:50],
        user_agent=(request.headers.get("user-agent") or "")[:255],
    ))
    db.commit()
    db.refresh(recruiter)
    return _serialize_recruiter_profile(recruiter)


class FaqEmailRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    message: str = Field(..., min_length=5, max_length=2000)


@router.post("/faq-email")
@limiter.limit("5/minute")
def send_faq_question(request: Request, body: FaqEmailRequest):
    send_faq_inquiry_email(body.name.strip(), body.email.strip(), body.message.strip())
    return {"message": "Your question has been sent. We will reply to your email shortly."}


@router.put("/me")
@router.put("/profile")
def update_user_profile(
    request: Request,
    body: ProfileUpdate,
    recruiter: Recruiter = Depends(get_current_recruiter),
    db: Session = Depends(get_db),
):
    return _apply_profile_update(request, body, recruiter, db)
