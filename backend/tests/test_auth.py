import uuid
from unittest.mock import patch
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.config import settings

client = TestClient(app)

def test_health_check():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["status"] in ["online", "healthy"]

def test_register_and_login():
    email = "testrecruiter@example.com"
    password = "Password123!"

    # Register
    reg_data = {
        "name": "Test Recruiter",
        "email": email,
        "company": "Enterprise Corp",
        "password": password
    }
    reg_res = client.post("/api/auth/register", json=reg_data)
    assert reg_res.status_code in [200, 201, 400] # 201 on new registration, 400 if already exists

    # Login
    login_data = {
        "email": email,
        "password": password
    }
    login_res = client.post("/api/auth/login", json=login_data)
    assert login_res.status_code == 200
    json_data = login_res.json()
    assert "access_token" in json_data
    assert json_data["email"] == email


def test_google_oauth_missing_payload(monkeypatch):
    monkeypatch.setattr(settings, "GOOGLE_CLIENT_ID", "test-google-client-id")
    res = client.post("/api/auth/google", json={})
    assert res.status_code == 400


def test_google_oauth_code_exchange_registers_and_issues_tokens(monkeypatch):
    monkeypatch.setattr(settings, "GOOGLE_CLIENT_ID", "test-google-client-id")
    monkeypatch.setattr(settings, "GOOGLE_CLIENT_SECRET", "test-google-client-secret")
    unique_email = f"google.{uuid.uuid4().hex[:8]}@example.com"

    def fake_google_http(url, data=None, headers=None):
        if "oauth2.googleapis.com/tokeninfo" in url:
            return {
                "aud": "test-google-client-id",
                "email": unique_email,
                "email_verified": "true",
                "name": "Google Recruiter",
            }
        if "oauth2.googleapis.com/token" in url:
            return {"id_token": "mock-id-token", "access_token": "mock-access-token"}
        raise AssertionError(f"Unexpected URL called: {url}")

    with patch("app.routers.auth._google_http_json", side_effect=fake_google_http):
        res = client.post(
            "/api/auth/google",
            json={"code": "mock-auth-code", "redirect_uri": "postmessage", "company": "Cloud Hiring"},
        )

    assert res.status_code == 200
    body = res.json()
    assert "access_token" in body
    assert "refresh_token" in body
    assert body["email"] == unique_email
    assert body["name"] == "Google Recruiter"
    assert body["company"] == "Cloud Hiring"


def test_google_oauth_rejects_audience_mismatch(monkeypatch):
    monkeypatch.setattr(settings, "GOOGLE_CLIENT_ID", "expected-client-id")
    with patch(
        "app.routers.auth._google_http_json",
        return_value={
            "aud": "wrong-client-id",
            "email": "attacker@example.com",
            "email_verified": "true",
        },
    ):
        res = client.post("/api/auth/google", json={"credential": "mock-credential"})

    assert res.status_code == 401


def test_only_authorized_email_receives_admin_access(monkeypatch):
    from app.core.database import SessionLocal
    from app.models.models import Recruiter
    from app.core.security import create_access_token

    monkeypatch.setattr(settings, "ADMIN_EMAIL", "jitendarendla@gmail.com")
    monkeypatch.setattr(settings, "GOOGLE_CLIENT_ID", "test-google-client-id")
    monkeypatch.setattr(settings, "GOOGLE_CLIENT_SECRET", "test-google-client-secret")

    # 1. Non-admin user cannot access any /api/admin/* endpoint even if DB flag is tampered
    non_admin_email = f"nonadmin.{uuid.uuid4().hex[:8]}@example.com"
    client.post(
        "/api/auth/register",
        json={
            "name": "Regular Recruiter",
            "email": non_admin_email,
            "company": "Hiring Co",
            "password": "Password123!",
        },
    )
    login_res = client.post(
        "/api/auth/login",
        json={"email": non_admin_email, "password": "Password123!"},
    )
    assert login_res.status_code == 200
    assert login_res.json()["is_admin"] is False
    non_admin_token = login_res.json()["access_token"]

    db = SessionLocal()
    try:
        rec = db.query(Recruiter).filter(Recruiter.email == non_admin_email).first()
        assert rec is not None
        rec.is_admin = True
        db.commit()
    finally:
        db.close()

    headers = {"Authorization": f"Bearer {non_admin_token}"}
    for endpoint in [
        "/api/admin/system-stats",
        "/api/admin/recruiters",
        "/api/admin/audit-logs",
        "/api/admin/server-health",
        "/api/admin/cors-config",
    ]:
        assert client.get(endpoint, headers=headers).status_code == 403

    me_res = client.get("/api/auth/me", headers=headers)
    assert me_res.status_code == 200
    assert me_res.json()["is_admin"] is False

    # 2. Authorized admin email receives admin access
    with patch(
        "app.routers.auth._google_http_json",
        side_effect=[
            {"id_token": "admin-id-token"},
            {
                "aud": "test-google-client-id",
                "email": "jitendarendla@gmail.com",
                "email_verified": "true",
                "name": "Jitendar Endla",
            },
        ],
    ):
        admin_login = client.post(
            "/api/auth/google",
            json={"code": "mock-admin-code", "redirect_uri": "postmessage"},
        )

    assert admin_login.status_code == 200
    assert admin_login.json()["is_admin"] is True
    admin_token = admin_login.json()["access_token"]
    admin_res = client.get(
        "/api/admin/system-stats",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert admin_res.status_code == 200


def test_profile_update_persists_mobile_and_fields():
    user_email = f"profile.{uuid.uuid4().hex[:8]}@example.com"
    client.post(
        "/api/auth/register",
        json={
            "name": "Initial User",
            "email": user_email,
            "company": "Initial Co",
            "password": "Password123!",
        },
    )
    login_res = client.post(
        "/api/auth/login",
        json={"email": user_email, "password": "Password123!"},
    )
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Reject invalid phone format
    bad_res = client.put(
        "/api/auth/me",
        headers=headers,
        json={"name": "Updated User", "email": user_email, "phone": "abc"},
    )
    assert bad_res.status_code == 400

    # Valid update persists across PUT /me and GET /me
    updated_email = f"updated.{uuid.uuid4().hex[:8]}@example.com"
    upd_res = client.put(
        "/api/auth/me",
        headers=headers,
        json={
            "name": "Updated User",
            "email": updated_email,
            "phone": "+1 512 555 0199",
            "company": "Talent Peak",
            "job_title": "Lead Technical Recruiter",
            "location": "Austin, TX",
            "linkedin": "https://linkedin.com/in/updateduser",
            "bio": "Cloud and SAP hiring specialist.",
        },
    )
    assert upd_res.status_code == 200
    data = upd_res.json()
    assert data["name"] == "Updated User"
    assert data["email"] == updated_email
    assert data["phone"] == "+1 512 555 0199"
    assert data["company"] == "Talent Peak"
    assert data["job_title"] == "Lead Technical Recruiter"
    assert data["location"] == "Austin, TX"
    assert data["bio"] == "Cloud and SAP hiring specialist."
    assert data["is_admin"] is False

    me_res = client.get("/api/auth/me", headers=headers)
    assert me_res.status_code == 200
    assert me_res.json()["phone"] == "+1 512 555 0199"
    assert me_res.json()["email"] == updated_email


def test_faq_email_endpoint_validates_and_dispatches():
    bad_res = client.post(
        "/api/auth/faq-email",
        json={"name": "A", "email": "not-an-email", "message": "Hi"},
    )
    assert bad_res.status_code == 422

    with patch("app.routers.auth.send_faq_inquiry_email", return_value={"status": "sent"}) as mock_send:
        ok_res = client.post(
            "/api/auth/faq-email",
            json={
                "name": "Recruiter One",
                "email": "recruiter1@example.com",
                "message": "Can we upload 500 resumes in a single batch?",
            },
        )
    assert ok_res.status_code == 200
    assert "sent" in ok_res.json()["message"].lower()
    mock_send.assert_called_once()


def test_readiness_and_token_rotation_and_logout_revocation():
    ready_res = client.get("/ready")
    assert ready_res.status_code in (200, 503)
    assert "checks" in ready_res.json()
    assert ready_res.json()["checks"]["database"] == "ok"

    email = f"rotate.{uuid.uuid4().hex[:8]}@example.com"
    password = "Password123!"
    reg = client.post("/api/auth/register", json={
        "name": "Rotation Tester",
        "email": email,
        "company": "Test Org",
        "password": password,
    })
    assert reg.status_code == 201

    login = client.post("/api/auth/login", json={"email": email, "password": password})
    assert login.status_code == 200
    access_1 = login.json()["access_token"]
    refresh_1 = login.json()["refresh_token"]

    # Refresh rotates refresh token and revokes previous refresh token
    ref = client.post("/api/auth/refresh", json={"refresh_token": refresh_1})
    assert ref.status_code == 200
    access_2 = ref.json()["access_token"]
    refresh_2 = ref.json()["refresh_token"]
    assert refresh_2 != refresh_1

    reuse = client.post("/api/auth/refresh", json={"refresh_token": refresh_1})
    assert reuse.status_code == 401

    # Logout revokes both access_2 and refresh_2 in DB
    out = client.post(
        "/api/auth/logout",
        headers={"Authorization": f"Bearer {access_2}"},
        json={"refresh_token": refresh_2},
    )
    assert out.status_code == 200

    me_after = client.get("/api/auth/me", headers={"Authorization": f"Bearer {access_2}"})
    assert me_after.status_code == 401
    ref_after = client.post("/api/auth/refresh", json={"refresh_token": refresh_2})
    assert ref_after.status_code == 401
