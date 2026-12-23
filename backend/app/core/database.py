import os
import urllib.parse
from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker
from app.core.config import settings

def get_database_url():
    env_db_url = os.getenv("DATABASE_URL", "").strip()
    if env_db_url:
        if env_db_url.startswith("postgres://"):
            env_db_url = env_db_url.replace("postgres://", "postgresql://", 1)
        elif env_db_url.startswith("postgres+"):
            env_db_url = env_db_url.replace("postgres+", "postgresql+", 1)
        return env_db_url

    encoded_password = urllib.parse.quote_plus(settings.POSTGRES_PASSWORD)
    return f"postgresql://{settings.POSTGRES_USER}:{encoded_password}@{settings.POSTGRES_SERVER}:{settings.POSTGRES_PORT}/{settings.POSTGRES_DB}"

def _ensure_table_columns(engine_obj, table_name: str, sqlite_cols: list[tuple[str, str]], pg_cols: list[tuple[str, str]]):
    """Idempotently add columns to an existing PostgreSQL or SQLite table."""
    try:
        with engine_obj.connect() as conn:
            dialect = engine_obj.dialect.name
            if dialect == "sqlite":
                rows = conn.execute(text(f"PRAGMA table_info({table_name})")).fetchall()
                if rows:
                    existing = {row[1] for row in rows}
                    for col_name, col_type in sqlite_cols:
                        if col_name not in existing:
                            conn.execute(text(f"ALTER TABLE {table_name} ADD COLUMN {col_name} {col_type};"))
                    conn.commit()
            else:
                for col_name, col_type in pg_cols:
                    conn.execute(text(f"ALTER TABLE {table_name} ADD COLUMN IF NOT EXISTS {col_name} {col_type};"))
                conn.commit()
    except Exception:
        pass

def _ensure_recruiter_columns(engine_obj):
    """Idempotently add profile and candidate evaluation columns to existing tables."""
    recruiter_cols = [
        ("phone", "VARCHAR(30) DEFAULT ''"),
        ("job_title", "VARCHAR(100) DEFAULT ''"),
        ("location", "VARCHAR(120) DEFAULT ''"),
        ("linkedin", "VARCHAR(255) DEFAULT ''"),
        ("bio", "TEXT DEFAULT ''"),
    ]
    candidate_sqlite_cols = [
        ("domain", "VARCHAR(100) DEFAULT 'General'"),
        ("role_title", "VARCHAR(150) DEFAULT 'Candidate'"),
        ("internships", "TEXT DEFAULT '[]'"),
        ("achievements", "TEXT DEFAULT '[]'"),
        ("soft_skills", "TEXT DEFAULT '[]'"),
        ("evaluation", "TEXT DEFAULT '{}'"),
    ]
    candidate_pg_cols = [
        ("domain", "VARCHAR(100) DEFAULT 'General'"),
        ("role_title", "VARCHAR(150) DEFAULT 'Candidate'"),
        ("internships", "JSON DEFAULT '[]'::json"),
        ("achievements", "JSON DEFAULT '[]'::json"),
        ("soft_skills", "JSON DEFAULT '[]'::json"),
        ("evaluation", "JSON DEFAULT '{}'::json"),
    ]
    _ensure_table_columns(engine_obj, "recruiters", recruiter_cols, recruiter_cols)
    _ensure_table_columns(engine_obj, "candidates", candidate_sqlite_cols, candidate_pg_cols)
    _ensure_table_columns(
        engine_obj,
        "upload_sessions",
        [("failed_files", "INTEGER DEFAULT 0"), ("file_errors", "TEXT DEFAULT '[]'")],
        [("failed_files", "INTEGER DEFAULT 0"), ("file_errors", "JSON DEFAULT '[]'::json")],
    )


def init_db_engine():
    # Firebase Realtime Database status (never log credentials/URLs)
    if settings.FIREBASE_DATABASE_URL:
        print("[INFO] Firebase Realtime Database configured.")

    env_db_url = os.getenv("DATABASE_URL", "").strip()
    if settings.ENVIRONMENT == "production" and not env_db_url and not settings.POSTGRES_PASSWORD:
        raise RuntimeError("DATABASE_URL must be configured in production.")

    db_url = get_database_url()
    try:
        engine = create_engine(db_url, pool_pre_ping=True, pool_size=5, max_overflow=10)
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
            try:
                conn.execute(text("ALTER TABLE upload_history ADD COLUMN IF NOT EXISTS session_id VARCHAR;"))
                conn.commit()
            except Exception:
                pass
        _ensure_recruiter_columns(engine)
        print("[INFO] Successfully connected to Database Storage Engine.")
        return engine
    except Exception as exc:
        if settings.ENVIRONMENT == "production":
            raise RuntimeError(f"Failed to connect to production PostgreSQL database: {exc}") from exc
        print("[INFO] Using local SQLite Database Engine for non-production environment.")
        sqlite_url = "sqlite:///./resume_analyzer.db"
        sqlite_engine = create_engine(sqlite_url, connect_args={"check_same_thread": False})
        _ensure_recruiter_columns(sqlite_engine)
        return sqlite_engine

engine = init_db_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
