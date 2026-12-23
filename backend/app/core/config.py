import os
import json
import secrets
from pydantic import ConfigDict
from pydantic_settings import BaseSettings

def _parse_cors_origins() -> list[str]:
    raw = os.getenv("CORS_ORIGINS", "").strip()
    if raw:
        try:
            parsed = json.loads(raw)
            if isinstance(parsed, list):
                return [str(o).strip().rstrip("/") for o in parsed if str(o).strip()]
        except Exception:
            return [o.strip().rstrip("/") for o in raw.split(",") if o.strip()]
    return [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
        "https://*.vercel.app",
        "https://*.onrender.com",
        "https://*.workers.dev",
    ]

class Settings(BaseSettings):
    PROJECT_NAME: str = "AI Resume Analyzer"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development").lower()
    ENABLE_DOCS: bool = os.getenv("ENABLE_DOCS", "false").lower() == "true"

    # Firebase Realtime Database Regional URL (configured via env)
    FIREBASE_DATABASE_URL: str = os.getenv("FIREBASE_DATABASE_URL", "")

    # Database Settings
    POSTGRES_USER: str = os.getenv("POSTGRES_USER", "postgres")
    POSTGRES_PASSWORD: str = os.getenv("POSTGRES_PASSWORD", "")
    POSTGRES_SERVER: str = os.getenv("POSTGRES_SERVER", "localhost")
    POSTGRES_PORT: str = os.getenv("POSTGRES_PORT", "5432")
    POSTGRES_DB: str = os.getenv("POSTGRES_DB", "resume_analyzer_db")

    # Security / JWT (Must be set via SECRET_KEY env var in production)
    SECRET_KEY: str = os.getenv("SECRET_KEY", "")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 # 24 hours
    REFRESH_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7 # 7 days

    # Resend Email Service Settings (Using Verified Custom Domain)
    RESEND_API_KEY: str = os.getenv("RESEND_API_KEY", "")
    RESEND_FROM_EMAIL: str = os.getenv("RESEND_FROM_EMAIL", "AI Resume Analyzer <onboarding@airesumeanalyzer.com>")

    # SMTP Fallback Email Settings
    SMTP_SERVER: str = os.getenv("SMTP_SERVER", "smtp.gmail.com")
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USERNAME: str = os.getenv("SMTP_USERNAME", "")
    SMTP_PASSWORD: str = os.getenv("SMTP_PASSWORD", "")

    # CORS Security Origins
    CORS_ORIGINS: list[str] = _parse_cors_origins()

    # Upload limits
    MAX_FILE_SIZE_MB: int = 10
    MAX_BATCH_SIZE_MB: int = int(os.getenv("MAX_BATCH_SIZE_MB", "100"))
    MAX_RESUMES_PER_UPLOAD: int = 1000
    ALLOWED_EXTENSIONS: set[str] = {"pdf", "doc", "docx", "txt"}
    UPLOAD_DIR: str = os.path.join(os.path.dirname(__file__), "..", "..", "uploads")
    QUARANTINE_DIR: str = os.path.join(os.path.dirname(__file__), "..", "..", "quarantine")
    REPORTS_DIR: str = os.path.join(os.path.dirname(__file__), "..", "..", "generated_reports")

    # OpenAI optional
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")

    # Google OAuth Configuration
    GOOGLE_CLIENT_ID: str = os.getenv("GOOGLE_CLIENT_ID", "")
    GOOGLE_CLIENT_SECRET: str = os.getenv("GOOGLE_CLIENT_SECRET", "")

    # Authorized Admin Account(s)
    ADMIN_EMAIL: str = os.getenv("ADMIN_EMAIL", "jitendarendla@gmail.com")

    model_config = ConfigDict(case_sensitive=True, env_file=".env")

settings = Settings()

if not settings.SECRET_KEY:
    if settings.ENVIRONMENT == "production":
        raise RuntimeError("SECRET_KEY environment variable must be configured in production.")
    settings.SECRET_KEY = secrets.token_hex(32)

os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
os.makedirs(settings.QUARANTINE_DIR, exist_ok=True)
os.makedirs(settings.REPORTS_DIR, exist_ok=True)
