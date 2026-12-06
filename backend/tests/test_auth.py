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
    assert reg_res.status_code in [200, 400] # 400 if already exists from previous run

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
