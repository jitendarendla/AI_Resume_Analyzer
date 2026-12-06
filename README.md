# AI Resume Analyzer

Enterprise-grade bulk resume parsing, candidate intelligence, and structured Excel reporting platform for recruiting and HR teams.

Upload up to **1,000 resumes per batch** (`.pdf`, `.doc`, `.docx`, `.txt`), extract clean structured candidate profiles via a **3-stage hybrid AI/NLP pipeline**, export executive-ready `.xlsx` workbooks, and manage isolated per-recruiter workspaces with Google OAuth 2.0 and JWT authentication.

> Detailed system diagrams, database schemas, and request lifecycles are documented in [ARCHITECTURE.md](./ARCHITECTURE.md).

---

## Core Capabilities

- **Bulk Batch Processing**: Concurrent `ThreadPoolExecutor` background processing supporting up to 1,000 resumes per batch (`<= 10 MB` per file).
- **Hybrid 3-Stage Extraction Engine**:
  1. Local **Ollama LLM** (`qwen2.5:1.5b`) when available locally.
  2. Optional cloud fallback (**Gemini** / **OpenAI**) configured via environment variables.
  3. High-speed **regex & NLP baseline** (`PyMuPDF`, `python-docx`) with normalized fields (`name`, `email`, `phone`, `location`, `title`, `skills`).
- **Executive `.xlsx` Reporting**: Styled 7-column spreadsheets (`S.No`, `Candidate Name`, `Email ID`, `Phone Number`, `Location`, `Technology / Title`, `Skills`) built with Pandas & OpenPyXL.
- **Authentication & Access Control**:
  - **Google OAuth 2.0** popup authorization code flow (`POST /api/auth/google`) and email/password auth.
  - **JWT Access & Refresh Tokens**, BCrypt password hashing, token revocation table, email OTP verification/reset via Resend/SMTP, and per-recruiter multi-tenant isolation.
- **Enterprise Hardening**:
  - Magic-byte file validation & automatic malware quarantine (`MZ` executables rejected).
  - Security headers (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `HSTS`, `COOP: same-origin-allow-popups`), SlowAPI rate limiting, and strict CORS allowlists.
  - Complete upload, download, and security `AuditLog` tracking.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4 (Light Graphite UI), Axios, Recharts, Lucide React |
| **Backend** | FastAPI, Gunicorn + Uvicorn workers, SQLAlchemy ORM, Pydantic v2, SlowAPI, PyMuPDF, python-docx, Pandas, OpenPyXL |
| **Database** | PostgreSQL 15 (Primary) with automatic SQLite fallback (`DATABASE_URL` configurable) |
| **Deployment** | Docker Compose (`docker-compose.yml`), Render Blueprint (`render.yaml`) |

---

## Repository Structure

```text
ai-resume-analyzer/
├── .env.example                    # Root environment variable template
├── .gitignore                      # Ignores secrets, DB files, caches, and build artifacts
├── ARCHITECTURE.md                 # End-to-end architecture diagrams & schema documentation
├── README.md                       # Setup, testing, and deployment guide
├── docker-compose.yml              # Multi-container stack (PostgreSQL + FastAPI + Next.js)
├── render.yaml                     # Render production web services blueprint
├── backend/
│   ├── app/
│   │   ├── core/                   # Config, DB engine, JWT/BCrypt security, CORS/headers, Firebase helper
│   │   ├── models/                 # SQLAlchemy ORM models (Recruiter, Candidate, Sessions, AuditLog)
│   │   ├── routers/                # API routes (/auth, /upload, /analysis, /reports, /admin)
│   │   ├── schemas/                # Pydantic request/response contracts
│   │   └── services/               # Parser, matching, Excel export, security scan, email OTP
│   ├── tests/
│   │   ├── test_auth.py            # Auth & Google OAuth unit tests
│   │   ├── test_production_security.py # Security headers, malware, parser & Excel audit suite
│   │   └── test_upload_parser.py   # Resume parser unit tests
│   ├── generated_reports/.gitkeep
│   ├── quarantine/.gitkeep
│   ├── uploads/.gitkeep
│   ├── .env.example                # Backend environment template
│   ├── Dockerfile                  # Python 3.11 container build
│   ├── gunicorn.conf.py            # Production worker configuration
│   └── requirements.txt            # Python dependencies
└── frontend/
    ├── public/
    │   └── logo.png                # Brand mark
    ├── src/
    │   ├── app/                    # Next.js App Router pages (/, /home, /login, /register, /dashboard, /upload, /candidates, /reports, /history, /admin, /profile)
    │   ├── components/
    │   │   ├── layout/             # Navbar, Sidebar, FloatingDock
    │   │   └── ui/                 # CandidateModal, GoogleAuthButton, StatCard
    │   ├── context/                # AuthContext provider
    │   ├── lib/                    # Axios client, date utilities, Firebase client wrapper
    │   └── proxy.ts                # Request routing proxy
    ├── Dockerfile                  # Multi-stage Next.js standalone build
    ├── next.config.ts              # Standalone output + /api/* backend rewrites
    ├── package.json
    └── tsconfig.json
```

---

## Local Development Setup

### 1. Configure Environment Files (Never Commit Secrets)

- Copy `backend/.env.example` to `backend/.env` and fill in database, `SECRET_KEY`, and optional `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `RESEND_API_KEY`.
- Create `frontend/.env.local` if enabling Google OAuth locally:
  ```env
  NEXT_PUBLIC_GOOGLE_CLIENT_ID=<your-google-oauth-client-id>
  ```

### 2. Run Backend (FastAPI)

```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# Linux/macOS:
# source venv/bin/activate

pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

### 3. Run Frontend (Next.js)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`. API calls proxy to `http://127.0.0.1:8000` automatically via [frontend/next.config.ts](./frontend/next.config.ts).

---

## Docker Compose

Create a root `.env` from [.env.example](./.env.example) (`POSTGRES_PASSWORD` and `SECRET_KEY` are required), then run:

```bash
docker-compose up --build -d
```

---

## Testing & Verification

### Backend Unit & Security Suites

```bash
cd backend
python -m pytest -q tests/
python tests/test_production_security.py
```

### Frontend Type-Check & Production Build

```bash
cd frontend
npx tsc --noEmit
npm run build
```

---

## Production Deployment (Render)

[render.yaml](./render.yaml) provisions `ai-resume-analyzer-backend` (FastAPI + Gunicorn) and `ai-resume-analyzer-frontend` (Next.js). All sensitive values are marked `sync: false` and must be configured in the Render Dashboard:

| Service | Required / Optional Env Vars |
| --- | --- |
| **Backend** | `SECRET_KEY` (auto-generated or manual), `DATABASE_URL`, `CORS_ORIGINS`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `RESEND_API_KEY`, `GEMINI_API_KEY`, `OPENAI_API_KEY` |
| **Frontend** | `NEXT_PUBLIC_API_URL` (auto-linked in Render), `NEXT_PUBLIC_GOOGLE_CLIENT_ID` |
