# AI Resume Analyzer — System Architecture

This document describes the complete end-to-end architecture of the **AI Resume Analyzer** platform, covering the frontend, backend API, hybrid AI/NLP resume parsing pipeline, Excel report generator, database schema, security controls, and deployment topologies.

---

## 1. High-Level System Architecture

The application uses a **3-tier decoupled architecture**:
- **Presentation Tier**: Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS v4.
- **Application & Processing Tier**: FastAPI + Gunicorn/Uvicorn cluster, SlowAPI rate limiting, background `ThreadPoolExecutor` workers, a 3-stage hybrid LLM/NLP parsing engine, and OpenPyXL report generation.
- **Persistence & Storage Tier**: PostgreSQL 15 via SQLAlchemy ORM (with automatic SQLite fallback `resume_analyzer.db`), local/Docker volume file storage (`uploads/`, `generated_reports/`, `quarantine/`), and optional Firebase Realtime Database HTTP integration.

```mermaid
flowchart TB
    subgraph Client["Client & Presentation Tier (Next.js 16 + React 19)"]
        Browser["Web Browser"]
        Pages["App Router Pages (/home, /dashboard, /upload, /candidates, /reports, /history, /admin, /profile)"]
        AuthCtx["AuthContext (JWT in localStorage)"]
        AxiosClient["Axios Client (src/lib/api.ts)"]
        Browser --> Pages --> AuthCtx --> AxiosClient
    end

    subgraph Edge["Gateway / Proxy & Middleware Layer"]
        NextRewrites["Next.js Rewrites (/api/* -> Backend)"]
        CORS["CORS & Security Headers Middleware"]
        RateLimiter["SlowAPI Rate Limiter (Per-IP Throttling)"]
    end

    subgraph Backend["Application & Processing Tier (FastAPI + Gunicorn/Uvicorn)"]
        Routers["API Routers (/api/auth, /api/upload, /api/analysis, /api/reports, /api/admin)"]
        SecSvc["Security Service (Extension, <=10MB Size, MZ Magic Byte Scan)"]
        ThreadPool["BackgroundTasks + ThreadPoolExecutor (max_workers=4)"]

        subgraph ParsingEngine["3-Stage Hybrid Resume Parsing Engine"]
            TextExt["PyMuPDF / python-docx / TXT + preprocess_resume_text"]
            Stage1["Stage 1: Ollama Local LLM (qwen2.5:1.5b)"]
            Stage2["Stage 2: Cloud Fallback (Gemini 1.5 Flash -> OpenAI gpt-4o-mini)"]
            Stage3["Stage 3: Rule-Based Regex & NLP Baseline + Merge"]
            TextExt --> Stage1 --> Stage2 --> Stage3
        end

        MatchSvc["Matching Service (JD Skill Overlap + ATS Score)"]
        ExcelSvc["Excel Service (Pandas + OpenPyXL Styled .xlsx)"]
        EmailSvc["Email Service (Resend REST API -> SMTP TLS Fallback)"]
    end

    subgraph Data["Persistence & Storage Tier"]
        PG[("PostgreSQL 15 (Primary via SQLAlchemy)")]
        SQLite[("SQLite Fallback (resume_analyzer.db)")]
        Disk["File & Volume Storage (uploads/, generated_reports/, quarantine/)"]
        Firebase["Firebase RTDB Helper (firebase_db.py)"]
    end

    AxiosClient -->|"HTTPS / REST + Bearer JWT"| NextRewrites --> CORS --> RateLimiter --> Routers
    Routers --> SecSvc
    Routers --> ThreadPool --> ParsingEngine --> MatchSvc
    Routers --> ExcelSvc
    Routers --> EmailSvc
    Routers --> PG
    PG -.->|"Connection Fallback"| SQLite
    SecSvc --> Disk
    ExcelSvc --> Disk
    Routers -.-> Firebase
```

---

## 2. Repository Structure

```text
ai-resume-analyzer/
├── docker-compose.yml              # Multi-container orchestration (postgres, backend, frontend)
├── render.yaml                     # Render Blueprint deployment configuration
├── .env.example                    # Environment variables template
├── .gitignore                      # Git ignore rules (envs, DBs, caches, uploads)
├── ARCHITECTURE.md                 # System architecture documentation
├── README.md                       # Project overview, setup, and deployment guide
├── backend/
│   ├── .env.example                # Backend environment template
│   ├── Dockerfile                  # Python 3.11-slim + Gunicorn/Uvicorn container
│   ├── gunicorn.conf.py            # Multi-worker load balancer configuration
│   ├── requirements.txt            # Python dependencies
│   ├── tests/
│   │   ├── test_auth.py            # Auth & Google OAuth tests
│   │   ├── test_production_security.py # Security & functional verification suite
│   │   └── test_upload_parser.py   # Upload & parser unit tests
│   └── app/
│       ├── main.py                 # FastAPI app, middleware, exception handlers, health routes
│       ├── core/
│       │   ├── config.py           # Settings (DB, JWT, Resend/SMTP, CORS, upload limits)
│       │   ├── database.py         # SQLAlchemy engine, PostgreSQL + SQLite fallback
│       │   ├── dependencies.py     # get_current_recruiter & get_current_admin auth guards
│       │   ├── firebase_db.py      # Firebase RTDB REST helpers (GET/PUT/PATCH/DELETE)
│       │   ├── middleware.py       # SecurityHeadersMiddleware
│       │   └── security.py         # BCrypt hashing, JWT encode/decode, token revocation
│       ├── models/
│       │   └── models.py           # SQLAlchemy ORM models
│       ├── schemas/
│       │   └── schemas.py          # Pydantic request/response schemas
│       ├── routers/
│       │   ├── auth.py             # /api/auth/* (JWT, Google OAuth, OTP, refresh, logout)
│       │   ├── upload.py           # /api/upload/*
│       │   ├── analysis.py         # /api/analysis/*
│       │   ├── reports.py          # /api/reports/*
│       │   └── admin.py            # /api/admin/*
│       └── services/
│           ├── parser_service.py   # Hybrid LLM + Regex/NLP resume extraction engine
│           ├── matching_service.py # ATS & JD skill matching engine
│           ├── excel_service.py    # Styled .xlsx executive report generator
│           ├── security_service.py # Upload validation & malware quarantine
│           └── email_service.py    # OTP email delivery (Resend + SMTP fallback)
└── frontend/
    ├── Dockerfile                  # 3-stage Node 20-alpine standalone Docker build
    ├── next.config.ts              # output: "standalone" + /api/* rewrites
    ├── package.json                # Next.js 16.2.10, React 19.2.4, Recharts, Axios
    └── src/
        ├── proxy.ts                # Next.js request matcher
        ├── context/AuthContext.tsx # Global authentication state & JWT lifecycle
        ├── lib/
        │   ├── api.ts              # Axios client with dynamic base URL & Bearer interceptor
        │   ├── dateUtils.ts        # Local date/time formatting helpers
        │   └── firebase.ts         # Firebase client configuration
        ├── components/
        │   ├── layout/             # Navbar.tsx, Sidebar.tsx, FloatingDock.tsx
        │   └── ui/                 # CandidateModal.tsx, GoogleAuthButton.tsx, StatCard.tsx
        └── app/
            ├── page.tsx, home/
            ├── login/, register/, forgot-password/, change-password/, profile/
            ├── dashboard/
            ├── upload/
            ├── candidates/
            ├── reports/, history/
            └── admin/
```

---

## 3. Frontend Architecture (`frontend/src/`)

- **Framework & Build**: Next.js `16.2.10` (App Router, Turbopack) configured with `output: "standalone"` in `frontend/next.config.ts`, plus `/api/:path*` rewrite routing to `NEXT_PUBLIC_API_URL`.
- **Authentication & State (`src/context/AuthContext.tsx`)**:
  - Persists the JWT token (`token`) and recruiter profile (`recruiter`) in `localStorage`.
  - Validates existing sessions on load via `GET /api/auth/me`.
  - Exposes `loginUser`, `loginWithEmail`, `loginWithGoogle`, `registerUser`, and `logoutUser`.
- **API Client (`src/lib/api.ts`)**:
  - Dynamically resolves the API base URL (`getApiBaseUrl()`) from `NEXT_PUBLIC_API_URL` or browser hostname (supporting Render `-frontend` to `-backend` host mapping, tunnels, LAN IPs, and localhost).
  - Request interceptor attaches `Authorization: Bearer <token>`.
  - Response interceptor clears stored auth state and redirects to `/login` on HTTP `401` on protected routes.
- **Pages & Modules**:
  - **Dashboard (`src/app/dashboard/page.tsx`)**: Displays KPI totals, date/week upload trends, folder distribution, skill breakdowns, and experience brackets using Recharts.
  - **Bulk Upload (`src/app/upload/page.tsx`)**: Supports drag-and-drop files/folders, batch submission to `/api/upload`, status polling on `/api/upload/status/{session_id}`, and immediate Excel export.
  - **Candidates Directory (`src/app/candidates/page.tsx` & `src/components/ui/CandidateModal.tsx`)**: Server-side pagination, folder filtering, search, ATS score filtering/sorting, and a 6-field candidate dossier modal (`Candidate Name`, `Email ID`, `Phone Number`, `Location`, `Technology/Title`, `Skills`).
  - **Reports & History (`src/app/reports/page.tsx`, `src/app/history/page.tsx`)**: Blob-based `.xlsx` downloads, report deletion, and upload/download audit history.
  - **Admin Server Control (`src/app/admin/page.tsx`)**: Admin dashboard with tabs for Server Health & Load Balancer metrics, live CORS origin management, storage cleanup, recruiter account administration, and security audit logs.

---

## 4. Backend Architecture (`backend/app/`)

### 4.1 Application Setup & Middleware (`app/main.py`)
- Automatically initializes ORM tables via `Base.metadata.create_all(bind=engine)` at startup.
- Configures SlowAPI (`Limiter(key_func=get_remote_address)`) with a custom `429` handler.
- Wraps requests in `cors_and_security_middleware` plus `CORSMiddleware` and custom handlers for `HTTPException`, `RateLimitExceeded`, and unhandled `Exception` so CORS and security headers are returned consistently across all status codes (`200`, `4xx`, `429`, `500`).
- Exposes health endpoints at `/`, `/health`, `/healthz`, and `/api/health`.

### 4.2 API Routers (`app/routers/`)

| Router | Prefix | Endpoints & Responsibilities |
| :--- | :--- | :--- |
| `auth.py` | `/api/auth` | `POST /register`, `POST /login` (access + refresh tokens), `POST /google` (OAuth 2.0), `POST /send-otp`, `POST /verify-otp`, `POST /reset-password-with-otp`, `POST /change-password`, `GET /me`, `PUT /me` / `PUT /profile` (`is_admin` granted strictly to `jitendarendla@gmail.com`). |
| `upload.py` | `/api/upload` | `POST ""` / `"/"` / `"/resumes"` / `"/bulk"` (batch upload up to `MAX_RESUMES_PER_UPLOAD=1000`), `GET /status/{session_id}`, `POST /reanalyze/{session_id}`. |
| `analysis.py` | `/api/analysis` | `GET /candidates` (paginated search, folder filter, ATS filter, dynamic sorting, and on-read sanitization of name/location/title), `GET /candidates/{candidate_id}`. |
| `reports.py` | `/api/reports` | `GET /export/{identifier}` & `DELETE /export/{identifier}`, `GET /history/uploads`, `DELETE /history/uploads/{upload_id}`, `GET /history/downloads`, `DELETE /history/downloads/{download_id}`, `GET /stats`. |
| `admin.py` | `/api/admin` | Admin-only routes (`get_current_admin`): `GET /recruiters`, `DELETE /recruiters/{recruiter_id}`, `GET /audit-logs`, `GET /system-stats`, `GET /server-health`, `GET /cors-config`, `PUT /cors-config`, `POST /maintenance/cleanup`. |

---

## 5. Resume Parsing, Matching & Excel Export Pipeline

### 5.1 Bulk Processing Flow

```mermaid
sequenceDiagram
    actor Recruiter
    participant UI as "Next.js (/upload)"
    participant API as "FastAPI (/api/upload)"
    participant Sec as "security_service"
    participant Pool as "ThreadPool (4 workers)"
    participant Parser as "parser_service"
    participant Match as "matching_service"
    participant DB as "PostgreSQL"
    participant Excel as "excel_service"

    Recruiter->>UI: Drop Resumes + Folder/Report Name
    UI->>API: POST /api/upload (Multipart + Bearer JWT)
    API->>Sec: validate_and_scan_file()
    alt Invalid or Malicious File
        Sec-->>API: Reject (quarantine EXE/DLL signatures)
    else Safe File
        API->>DB: Create UploadSession (PROCESSING) + UploadHistory + AuditLog
        API-->>UI: Return session_id
        API->>Pool: BackgroundTasks -> run_bulk_processing()
        loop Per Resume (up to 4 concurrent threads)
            Pool->>Parser: extract_text_from_file() + parse_resume_content()
            Pool->>Match: match_candidate_to_jd()
            Pool->>DB: Insert Candidate & CandidateMatch + increment processed_files
        end
        Pool->>DB: Mark UploadSession COMPLETED
    end
    UI->>API: Poll GET /api/upload/status/{session_id}
    Recruiter->>UI: Download Excel Report
    UI->>API: GET /api/reports/export/{identifier}
    API->>Excel: generate_excel_report()
    API->>DB: Log DownloadHistory + AuditLog
    API-->>Recruiter: Stream .xlsx FileResponse
```

### 5.2 Hybrid Extraction Engine (`app/services/parser_service.py`)
1. **File Text Extraction (`extract_text_from_file`)**:
   - **PDF**: Reads up to the first 5 pages via PyMuPDF (`fitz`).
   - **DOCX**: Reads paragraphs and tables via `python-docx`.
   - **TXT / DOC**: UTF-8 text read with error fallback.
   - **Pre-sanitization (`preprocess_resume_text`)**: Normalizes middle dots (`·`), bullets (`•`), pilcrows (`¶`), non-breaking spaces (`\xa0`), and extra whitespace.
2. **3-Stage Extraction (`parse_resume_content` & `parse_resume_with_llm`)**:
   - **Stage 1 — Local LLM (Ollama)**: Calls `{OLLAMA_HOST}/api/generate` (default `qwen2.5:1.5b`, JSON output mode, `3.5s` timeout) when `ENABLE_OLLAMA != "false"`.
   - **Stage 2 — Cloud LLM Fallback**: Tries **Gemini `1.5 Flash`** (`GEMINI_API_KEY`) and then **OpenAI `gpt-4o-mini`** (`OPENAI_API_KEY`).
   - **Stage 3 — Rule-Based Regex & NLP Baseline**: `extract_rule_based_details()` and `extract_all_skills_comprehensively()` always execute as an instant baseline and merge with LLM results.
3. **Field Cleaning & Normalization**:
   - **Name**: `extract_top_of_page_name()` scans top resume lines while rejecting headers and job titles (`REJECT_NAME_HEADER_PATTERNS`, `JOB_TITLE_KEYWORDS`); `clean_candidate_name()` falls back to `infer_name_from_email_or_filename()`.
   - **Location**: `clean_candidate_location()` validates against global `LOCATION_INDICATORS` and filters out leaked technologies (`INVALID_LOC_KEYWORDS`, `LOCATION_SKILLS_KEYWORDS`, `SKILLS_DATABASE`).
   - **Technology/Title**: `extract_technology_title()` checks top 25 lines, filename hints, and dominant extracted skills.
   - **Skills**: `extract_all_skills_comprehensively()` combines `SKILLS_LEXICON` regex matching (`SKILL_REGEX_MAP`) with structured skill/solution-stack section parsing.

### 5.3 Matching & Reporting
- **ATS & JD Matching (`app/services/matching_service.py`)**: Expands synonyms via `SYNONYM_GROUPS`, computes skill overlap (`70%` weight) and JD keyword overlap (`30%` weight) into `ats_score` and `skill_match_pct` (with a baseline score formula when no JD is supplied).
- **Excel Report Generator (`app/services/excel_service.py`)**: Re-applies name, location, title, and comprehensive skill sanitization at export time and writes an Executive Navy styled `.xlsx` sheet (`Candidate Summary`, frozen header row, explicit column widths) with 7 columns: `S.No`, `Candidate Name`, `Email ID`, `Phone Number`, `Location`, `Technology/Title`, `Skills`.

---

## 6. Database Schema (`app/models/models.py`)

```mermaid
erDiagram
    RECRUITERS ||--o{ UPLOAD_SESSIONS : "creates"
    RECRUITERS ||--o{ CANDIDATES : "owns"
    RECRUITERS ||--o{ UPLOAD_HISTORY : "logs"
    RECRUITERS ||--o{ DOWNLOAD_HISTORY : "tracks"
    RECRUITERS ||--o{ AUDIT_LOGS : "triggers"
    UPLOAD_SESSIONS ||--o{ CANDIDATES : "contains"
    UPLOAD_SESSIONS ||--o{ REPORTS : "generates"
    CANDIDATES ||--o| CANDIDATE_MATCHES : "scored_by"

    RECRUITERS {
        string id PK
        string name
        string email UK
        string company
        string password_hash
        boolean is_admin
        datetime created_at
    }
    UPLOAD_SESSIONS {
        string id PK
        string recruiter_id FK
        string report_name
        text job_description
        int total_files
        int processed_files
        string status
        datetime created_at
    }
    CANDIDATES {
        string id PK
        string session_id FK
        string recruiter_id FK
        string name
        string email
        string phone
        string location
        json skills
        string education
        float experience_years
        json certifications
        string linkedin
        string github
        json projects
        string file_name
        string file_path
        text raw_text
        datetime created_at
    }
    CANDIDATE_MATCHES {
        string id PK
        string candidate_id FK
        float ats_score
        float skill_match_pct
        json matched_skills
        json missing_skills
        int ranking
    }
    REPORTS {
        string id PK
        string session_id FK
        string recruiter_id FK
        string report_name
        string excel_path
        datetime created_at
    }
    UPLOAD_HISTORY {
        string id PK
        string session_id
        string recruiter_id FK
        string report_name
        int resume_count
        datetime created_at
    }
    DOWNLOAD_HISTORY {
        string id PK
        string recruiter_id FK
        string report_name
        string excel_file
        datetime download_date
    }
    AUDIT_LOGS {
        string id PK
        string recruiter_id FK
        string action
        string ip_address
        string user_agent
        datetime timestamp
    }
    OTPS {
        string id PK
        string email
        string otp_code
        datetime expires_at
        boolean is_used
    }
```

---

## 7. Security Controls

| Control Area | Implementation | Location |
| :--- | :--- | :--- |
| **Password Hashing** | BCrypt with per-password salt (`get_password_hash`, `verify_password`) | `backend/app/core/security.py` |
| **JWT Authentication** | HS256 access tokens (24h) & refresh tokens (7d) + `revoked_tokens` set | `backend/app/core/security.py` |
| **Tenant & Role Isolation** | `get_current_recruiter` scopes queries by `recruiter.id`; `get_current_admin` gates `/api/admin/*` | `backend/app/core/dependencies.py` |
| **Malware & Upload Defense** | Path traversal sanitization (`os.path.basename`), `.pdf/.doc/.docx/.txt` whitelist, `10 MB` cap, first-1024-byte `MZ` header detection & file quarantine | `backend/app/services/security_service.py` |
| **Rate Limiting** | SlowAPI per-IP limits (`5/min` register, `10/min` login, `3/min` OTP, `30/min` upload) | `backend/app/routers/auth.py`, `upload.py` |
| **HTTP Security Headers** | `X-Content-Type-Options: nosniff`, `X-XSS-Protection: 1; mode=block`, `Referrer-Policy`, `Cross-Origin-Resource-Policy`, `Cross-Origin-Opener-Policy` | `backend/app/main.py`, `middleware.py` |
| **SQL Injection Prevention** | Parameterized SQLAlchemy ORM queries | `backend/app/routers/*` |

---

## 8. Deployment & Infrastructure Architecture

1. **Docker Compose Topology (`docker-compose.yml`)**:
   - `postgres` (`postgres:15-alpine`): Healthchecked with `pg_isready` and backed by named persistent volume `pgdata`.
   - `backend` (`backend/Dockerfile`): Python `3.11-slim` running `gunicorn -c gunicorn.conf.py app.main:app` (2–8 auto-scaled `UvicornWorker` processes, 1000 worker connections, `preload_app=True`) with volumes `uploads_data`, `reports_data`, and `quarantine_data`.
   - `frontend` (`frontend/Dockerfile`): 3-stage `node:20-alpine` standalone Next.js build running as non-root `nextjs` user on port `3000`.
2. **Cloud Stack (`render.yaml` / Vercel / Neon)**:
   - **Database**: Serverless **Neon PostgreSQL** via `DATABASE_URL` (falls back to SQLite `resume_analyzer.db` if PostgreSQL is unreachable).
   - **Backend**: **Render** Docker/Python web service with `/health` health check.
   - **Frontend**: **Vercel** or **Render** Node web service pointing `NEXT_PUBLIC_API_URL` to the deployed backend.
