# Data Retention, Privacy & Automated Screening Policy

## 1. Candidate Personal Data & Retention Controls
Uploaded resumes frequently include personally identifiable information (name, email address, phone number, location, work history, education, certifications, and projects).

- **Purpose limitation:** Resume files and parsed attributes are stored solely for candidate evaluation, shortlist filtering, and Excel report export within the authenticated recruiter's workspace.
- **Deletion API (`DELETE /api/analysis/candidates/{candidate_id}`):** Recruiters can delete any candidate record belonging to their account (or admins across the workspace). Deleting a candidate removes the database record, cascades match records, deletes the corresponding resume file from storage when present within the configured upload directory, and writes an entry to `AuditLog`.
- **Storage cleanup:** Administrators can run maintenance cleanup (`POST /api/admin/maintenance/cleanup`) to clear quarantine and generated report artifacts.
- **Production requirement before handling live PII:** Configure durable, private object storage (S3 / R2 / GCS / Azure Blob) with bucket lifecycle expiration policies, managed PostgreSQL encryption at rest, and restricted backup access.

## 2. Automated Candidate Scoring & Human-Review Policy
- **Assistive scoring only:** Parameter scores (`02` through `08`), overall scores, advice notes, and project suggestions are **decision-support summaries** generated from structured resume heuristics and optional LLM extraction.
- **No protected characteristics:** Scoring rubrics evaluate skills, education, projects, experience/internships, certifications, achievements, and soft skills only. Do not infer or filter by protected characteristics (age, gender, race, religion, nationality, disability, marital status).
- **Mandatory human review:** Recruiters must review underlying resume evidence before advancing or rejecting any candidate. Never rely solely on automated scores for final hiring decisions.
- **Pre-launch validation:** Conduct representative test-set evaluation and adverse-impact review across diverse multi-field resumes prior to live hiring use.

## 3. Remaining External Infrastructure Requirements (Must Be Provisioned Outside Repo)
Even after repository code checks pass, production launch remains **NO-GO** until the following cloud/account controls are configured and verified:
1. Managed PostgreSQL (`DATABASE_URL`) with automated backups and formal migration strategy (e.g. Alembic).
2. Private durable object storage (S3 / Cloudflare R2 / GCS) replacing local disk `uploads/`, `generated_reports/`, and `quarantine/` for multi-instance / restart persistence.
3. Shared Redis store for SlowAPI rate limiting across worker processes.
4. Verified Resend sender domain (`RESEND_API_KEY`, `MAIL_FROM`) tested end-to-end without OTP logging.
5. Exact production HTTPS domains tested with Google OAuth (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, authorized origins & redirect URIs) and exact `CORS_ORIGINS` (no wildcards).
6. Cookie-based `HttpOnly` token architecture evaluation if strict XSS isolation is required across the frontend/API origins.
7. Container image vulnerability scanning, secret scanning across git history, secret rotation of any previously exposed credentials, and live DNS/TLS verification.
