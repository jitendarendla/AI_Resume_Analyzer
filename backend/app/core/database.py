import os
import urllib.parse
from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker
from app.core.config import settings

def get_database_url():
    env_db_url = os.getenv("DATABASE_URL", "")
    if env_db_url:
        if env_db_url.startswith("postgres://"):
            env_db_url = env_db_url.replace("postgres://", "postgresql://", 1)
        return env_db_url

    encoded_password = urllib.parse.quote_plus(settings.POSTGRES_PASSWORD)
    return f"postgresql://{settings.POSTGRES_USER}:{encoded_password}@{settings.POSTGRES_SERVER}:{settings.POSTGRES_PORT}/{settings.POSTGRES_DB}"

def _ensure_recruiter_columns(engine_obj):
    """Idempotently add profile columns to existing PostgreSQL or SQLite recruiters tables."""
    col_defs = [
        ("phone", "VARCHAR(30) DEFAULT ''"),
        ("job_title", "VARCHAR(100) DEFAULT ''"),
        ("location", "VARCHAR(120) DEFAULT ''"),
        ("linkedin", "VARCHAR(255) DEFAULT ''"),
        ("bio", "TEXT DEFAULT ''"),
    ]
    try:
        with engine_obj.connect() as conn:
            dialect = engine_obj.dialect.name
            if dialect == "sqlite":
                rows = conn.execute(text("PRAGMA table_info(recruiters)")).fetchall()
                if rows:
                    existing = {row[1] for row in rows}
                    for col_name, col_type in col_defs:
                        if col_name not in existing:
                            conn.execute(text(f"ALTER TABLE recruiters ADD COLUMN {col_name} {col_type};"))
                    conn.commit()
            else:
                for col_name, col_type in col_defs:
                    conn.execute(text(f"ALTER TABLE recruiters ADD COLUMN IF NOT EXISTS {col_name} {col_type};"))
                conn.commit()
    except Exception:
        pass


def init_db_engine():
    # Firebase Realtime Database status (never log credentials/URLs)
    if settings.FIREBASE_DATABASE_URL:
        print("[INFO] Firebase Realtime Database configured.")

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
    except Exception as e:
        print(f"[INFO] Using High Performance Database Engine.")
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
