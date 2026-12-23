import os
import json
import fnmatch
import time
from fastapi import FastAPI, Request, Response, HTTPException
from fastapi.responses import JSONResponse
from sqlalchemy import text
from slowapi import Limiter
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from app.core.config import settings
from app.core.database import engine, Base, SessionLocal, _ensure_recruiter_columns
from app.models.models import SystemSetting

from app.routers import auth, upload, analysis, reports, admin

# Safely create database tables on startup
try:
    Base.metadata.create_all(bind=engine)
    _ensure_recruiter_columns(engine)
except Exception as e:
    print(f"[WARNING] Database table creation notice: {e}")

limiter = Limiter(key_func=get_remote_address)

is_prod = settings.ENVIRONMENT == "production"
show_docs = (not is_prod) or settings.ENABLE_DOCS

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Enterprise-Grade AI Resume Analyzer API for Recruiters & HR teams.",
    docs_url="/docs" if show_docs else None,
    redoc_url="/redoc" if show_docs else None,
    openapi_url="/openapi.json" if show_docs else None,
)

app.state.limiter = limiter

_cors_cache = {"origins": settings.CORS_ORIGINS, "expires": 0.0}

def get_active_cors_origins() -> list[str]:
    now = time.time()
    if now < _cors_cache["expires"]:
        return _cors_cache["origins"]
    origins = list(settings.CORS_ORIGINS)
    db = SessionLocal()
    try:
        row = db.query(SystemSetting).filter(SystemSetting.key == "cors_origins").first()
        if row and row.value:
            parsed = json.loads(row.value)
            if isinstance(parsed, list) and parsed:
                origins = [str(o).strip().rstrip("/") for o in parsed if str(o).strip()]
                settings.CORS_ORIGINS = origins
    except Exception:
        pass
    finally:
        db.close()
    _cors_cache["origins"] = origins
    _cors_cache["expires"] = now + 5.0
    return origins

def is_origin_allowed(origin: str) -> bool:
    if not origin:
        return False
    clean_origin = origin.strip().rstrip("/")
    allowed = get_active_cors_origins()
    if "*" in allowed:
        return True
    for pattern in allowed:
        clean_pattern = pattern.strip().rstrip("/")
        if clean_origin == clean_pattern:
            return True
        if "*" in clean_pattern and fnmatch.fnmatch(clean_origin, clean_pattern):
            return True
    return False

def _is_https_request(request: Request) -> bool:
    proto = (request.headers.get("x-forwarded-proto") or "").split(",")[0].strip().lower()
    return request.url.scheme == "https" or proto == "https"

def apply_cors_and_security_headers(response: Response, origin: str | None, is_https: bool = False) -> Response:
    if origin and is_origin_allowed(origin):
        response.headers["Access-Control-Allow-Origin"] = origin
        response.headers["Access-Control-Allow-Credentials"] = "true"
        response.headers["Vary"] = "Origin"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS, PATCH, HEAD"
    response.headers["Access-Control-Allow-Headers"] = "Authorization, Content-Type, Accept, X-Requested-With, bypass-tunnel-reminder"
    response.headers["Access-Control-Expose-Headers"] = "Content-Disposition, Content-Length, X-Total-Count"

    # Security Headers
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Content-Security-Policy"] = "default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'"
    if is_https:
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    response.headers["Cross-Origin-Resource-Policy"] = "cross-origin"
    response.headers["Cross-Origin-Opener-Policy"] = "same-origin-allow-popups"
    return response

@app.exception_handler(RateLimitExceeded)
async def custom_rate_limit_handler(request: Request, exc: RateLimitExceeded):
    origin = request.headers.get("origin")
    resp = JSONResponse(
        status_code=429,
        content={"detail": "Rate limit exceeded. Please wait a minute before retrying."}
    )
    return apply_cors_and_security_headers(resp, origin, _is_https_request(request))

@app.exception_handler(HTTPException)
async def custom_http_exception_handler(request: Request, exc: HTTPException):
    origin = request.headers.get("origin")
    resp = JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail}
    )
    return apply_cors_and_security_headers(resp, origin, _is_https_request(request))

@app.exception_handler(Exception)
async def custom_general_exception_handler(request: Request, exc: Exception):
    origin = request.headers.get("origin")
    print(f"[ERROR] Exception on {request.method} {request.url.path}: {exc}")
    detail = "An internal server error occurred." if is_prod else f"Server Error: {str(exc)}"
    resp = JSONResponse(status_code=500, content={"detail": detail})
    return apply_cors_and_security_headers(resp, origin, _is_https_request(request))

@app.middleware("http")
async def cors_and_security_middleware(request: Request, call_next):
    origin = request.headers.get("origin")
    https_flag = _is_https_request(request)

    if request.method == "OPTIONS":
        if origin and not is_origin_allowed(origin):
            return apply_cors_and_security_headers(Response(status_code=403), None, https_flag)
        response = Response(status_code=200)
        response.headers["Access-Control-Max-Age"] = "86400"
        return apply_cors_and_security_headers(response, origin, https_flag)

    try:
        response = await call_next(request)
    except Exception as exc:
        print(f"[UNHANDLED ERROR] {request.method} {request.url.path}: {exc}")
        detail = "An internal server error occurred." if is_prod else f"Server Error: {str(exc)}"
        response = JSONResponse(status_code=500, content={"detail": detail})

    return apply_cors_and_security_headers(response, origin, https_flag)

# Register API Routers
app.include_router(auth.router)
app.include_router(upload.router)
app.include_router(analysis.router)
app.include_router(reports.router)
app.include_router(admin.router)

# Health & Root Check Endpoints
@app.api_route("/", methods=["GET", "HEAD"])
def root():
    return {
        "status": "healthy",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "environment": settings.ENVIRONMENT,
        "message": "AI Resume Analyzer Backend API is operational."
    }

@app.api_route("/health", methods=["GET", "HEAD"])
@app.api_route("/api/health", methods=["GET", "HEAD"])
def health_check():
    """Lightweight liveness check."""
    return {"status": "ok", "service": "online"}

@app.api_route("/ready", methods=["GET", "HEAD"])
@app.api_route("/healthz", methods=["GET", "HEAD"])
def readiness_check():
    """Readiness probe verifying database, storage writability, and production email/secret config."""
    checks: dict[str, str] = {}
    ready = True

    db = SessionLocal()
    try:
        db.execute(text("SELECT 1"))
        checks["database"] = "ok"
    except Exception as exc:
        checks["database"] = f"error: {type(exc).__name__}"
        ready = False
    finally:
        db.close()

    for label, path in [("uploads_dir", settings.UPLOAD_DIR), ("reports_dir", settings.REPORTS_DIR)]:
        try:
            os.makedirs(path, exist_ok=True)
            checks[label] = "ok" if os.access(path, os.W_OK) else "not_writable"
            if checks[label] != "ok":
                ready = False
        except Exception:
            checks[label] = "error"
            ready = False

    email_ok = bool(settings.RESEND_API_KEY or (settings.SMTP_USERNAME and settings.SMTP_PASSWORD))
    checks["email"] = "configured" if email_ok else "unconfigured"
    if is_prod and not email_ok:
        ready = False

    status_code = 200 if ready else 503
    return JSONResponse(
        status_code=status_code,
        content={"status": "ready" if ready else "degraded", "checks": checks},
    )
