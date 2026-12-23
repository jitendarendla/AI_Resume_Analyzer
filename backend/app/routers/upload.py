import os
import shutil
import gc
import concurrent.futures
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, BackgroundTasks, Request
from sqlalchemy.orm import Session
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.core.database import get_db, SessionLocal
from app.core.config import settings
from app.core.dependencies import get_current_recruiter
from app.models.models import Recruiter, UploadSession, Candidate, CandidateMatch, UploadHistory, AuditLog
from app.services.security_service import validate_and_scan_file
from app.services.parser_service import extract_text_from_file, parse_resume_content, extract_rule_based_details, clean_candidate_name, clean_candidate_location
from app.services.matching_service import match_candidate_to_jd

router = APIRouter(prefix="/api/upload", tags=["Resume Upload"])
limiter = Limiter(key_func=get_remote_address)

# Max 4 concurrent worker threads to prevent RAM memory spikes on 512MB RAM server instances
thread_pool = concurrent.futures.ThreadPoolExecutor(max_workers=4)

def process_single_resume(session_id: str, recruiter_id: str, file_path: str, filename: str, job_description: str) -> Optional[dict]:
    db: Session = SessionLocal()
    file_error: Optional[dict] = None
    try:
        try:
            raw_text = extract_text_from_file(file_path)
            parsed = parse_resume_content(raw_text, filename)
        except Exception as parse_err:
            print(f"[WARNING] Text extraction error for {filename}: {parse_err}")
            raw_text = f"Text extraction fallback notice: {str(parse_err)}"
            parsed = extract_rule_based_details(raw_text, filename)

        raw_name = parsed.get("name") or ""
        email = parsed.get("email") or ""
        phone = parsed.get("phone") or ""
        raw_loc = parsed.get("location") or ""
        
        c_name = clean_candidate_name(raw_name, filename, email, raw_text)
        c_loc = clean_candidate_location(raw_loc, raw_text)

        match_res = match_candidate_to_jd(
            parsed.get("skills") or [],
            raw_text,
            job_description,
            parsed_data=parsed,
        )
        evaluation = match_res.get("evaluation") or {}

        candidate = Candidate(
            session_id=session_id,
            recruiter_id=recruiter_id,
            name=str(c_name or "Unknown Candidate")[:100],
            email=str(email or "")[:120],
            phone=str(phone or "")[:50],
            location=str(c_loc or "")[:100],
            domain=str(parsed.get("domain") or evaluation.get("domain") or "General")[:100],
            role_title=str(parsed.get("role_title") or "Candidate")[:150],
            skills=parsed.get("skills") or [],
            education=str(parsed.get("education") or "")[:255],
            experience_years=float(parsed.get("experience_years") or 0.0),
            certifications=parsed.get("certifications") or [],
            linkedin=str(parsed.get("linkedin") or "")[:255],
            github=str(parsed.get("github") or "")[:255],
            projects=parsed.get("projects") or [],
            internships=parsed.get("internships") or [],
            achievements=parsed.get("achievements") or [],
            soft_skills=parsed.get("soft_skills") or [],
            evaluation=evaluation,
            file_name=str(filename or "resume")[:255],
            file_path=str(file_path or "")[:500],
            raw_text=raw_text
        )
        db.add(candidate)
        db.flush()

        match_obj = CandidateMatch(
            candidate_id=candidate.id,
            ats_score=match_res["ats_score"],
            skill_match_pct=match_res["skill_match_pct"],
            matched_skills=match_res["matched_skills"],
            missing_skills=match_res["missing_skills"]
        )
        db.add(match_obj)
        db.commit()
    except Exception as e:
        db.rollback()
        print(f"[ERROR] Failed to process resume {filename}: {e}")
        file_error = {"filename": filename, "error": str(e)[:200]}
    finally:
        # Atomic counter increment guaranteed even on individual file failure
        try:
            updates = {UploadSession.processed_files: UploadSession.processed_files + 1}
            if file_error is not None:
                updates[UploadSession.failed_files] = UploadSession.failed_files + 1
            db.query(UploadSession).filter(UploadSession.id == session_id).update(updates)
            db.commit()
        except Exception as inc_err:
            db.rollback()
            print(f"[ERROR] Increment status failed for session {session_id}: {inc_err}")
        finally:
            db.close()
            gc.collect()
    return file_error

def run_bulk_processing(session_id: str, recruiter_id: str, file_tuples: list, job_description: str):
    futures = [
        thread_pool.submit(process_single_resume, session_id, recruiter_id, fp, fname, job_description)
        for fp, fname in file_tuples
    ]
    concurrent.futures.wait(futures)

    errors = []
    for fut in futures:
        try:
            err = fut.result()
            if err:
                errors.append(err)
        except Exception as exc:
            errors.append({"filename": "unknown", "error": str(exc)[:200]})

    db: Session = SessionLocal()
    try:
        session_obj = db.query(UploadSession).filter(UploadSession.id == session_id).first()
        if session_obj:
            total = len(file_tuples)
            failed_count = len(errors)
            session_obj.processed_files = total
            session_obj.failed_files = failed_count
            session_obj.file_errors = errors[:50]
            if failed_count >= total and total > 0:
                session_obj.status = "FAILED"
            elif failed_count > 0:
                session_obj.status = "PARTIAL"
            else:
                session_obj.status = "COMPLETED"
            db.commit()
    except Exception as e:
        db.rollback()
        print(f"[ERROR] Finalizing session {session_id} failed: {e}")
    finally:
        db.close()
        gc.collect()

def run_reanalyze_processing(session_id: str, job_description: str):
    db: Session = SessionLocal()
    try:
        candidates = db.query(Candidate).filter(Candidate.session_id == session_id).all()
        for cand in candidates:
            try:
                raw_text = cand.raw_text or extract_text_from_file(cand.file_path)
                parsed = parse_resume_content(raw_text, cand.file_name)
            except Exception as e:
                raw_text = cand.raw_text or ""
                parsed = extract_rule_based_details(raw_text, cand.file_name)

            cand.name = parsed.get("name") or cand.name
            cand.skills = parsed.get("skills") or cand.skills
            cand.education = str(parsed.get("education") or cand.education or "")[:255]
            cand.experience_years = float(parsed.get("experience_years") or cand.experience_years or 0.0)
            cand.certifications = parsed.get("certifications") or cand.certifications
            cand.projects = parsed.get("projects") or cand.projects
            cand.domain = str(parsed.get("domain") or cand.domain or "General")[:100]
            cand.role_title = str(parsed.get("role_title") or cand.role_title or "Candidate")[:150]
            cand.internships = parsed.get("internships") or cand.internships or []
            cand.achievements = parsed.get("achievements") or cand.achievements or []
            cand.soft_skills = parsed.get("soft_skills") or cand.soft_skills or []

            db.query(CandidateMatch).filter(CandidateMatch.candidate_id == cand.id).delete()
            db.flush()

            match_res = match_candidate_to_jd(
                cand.skills or [],
                raw_text,
                job_description,
                parsed_data=parsed,
            )
            cand.evaluation = match_res.get("evaluation") or {}
            match_obj = CandidateMatch(
                candidate_id=cand.id,
                ats_score=match_res["ats_score"],
                skill_match_pct=match_res["skill_match_pct"],
                matched_skills=match_res["matched_skills"],
                missing_skills=match_res["missing_skills"]
            )
            db.add(match_obj)
            db.query(UploadSession).filter(UploadSession.id == session_id).update(
                {UploadSession.processed_files: UploadSession.processed_files + 1}
            )
            db.commit()

        session_obj = db.query(UploadSession).filter(UploadSession.id == session_id).first()
        if session_obj:
            session_obj.status = "COMPLETED"
            db.commit()
    except Exception as e:
        db.rollback()
        print(f"[ERROR] During re-analysis of session {session_id}: {e}")
    finally:
        db.close()

@router.post("")
@router.post("/")
@router.post("/resumes")
@router.post("/bulk")
@limiter.limit("30/minute")
async def upload_resumes(
    request: Request,
    background_tasks: BackgroundTasks,
    files: List[UploadFile] = File(...),
    report_name: Optional[str] = Form("Resume Report"),
    job_description: Optional[str] = Form(""),
    recruiter: Recruiter = Depends(get_current_recruiter),
    db: Session = Depends(get_db)
):
    if not files or len(files) == 0:
        raise HTTPException(status_code=400, detail="No files provided.")

    if len(files) > settings.MAX_RESUMES_PER_UPLOAD:
        raise HTTPException(status_code=400, detail=f"Maximum allowed resumes per batch is {settings.MAX_RESUMES_PER_UPLOAD}.")

    safe_report_name = (report_name or "Resume Report").strip()[:150] or "Resume Report"
    session_obj = UploadSession(
        recruiter_id=recruiter.id,
        report_name=safe_report_name,
        job_description=job_description,
        total_files=len(files),
        processed_files=0,
        status="PROCESSING"
    )
    db.add(session_obj)
    db.commit()
    db.refresh(session_obj)

    session_upload_dir = os.path.join(settings.UPLOAD_DIR, session_obj.id)
    os.makedirs(session_upload_dir, exist_ok=True)

    file_tuples = []
    rejected_files = []
    total_batch_bytes = 0
    max_batch_bytes = settings.MAX_BATCH_SIZE_MB * 1024 * 1024

    for file in files:
        raw_name = getattr(file, "filename", None) or "resume"
        clean_filename = os.path.basename(raw_name)
        is_safe, msg = validate_and_scan_file(file)
        if not is_safe:
            rejected_files.append({"filename": clean_filename, "reason": msg})
            continue

        file.file.seek(0, os.SEEK_END)
        file_size = file.file.tell()
        file.file.seek(0)
        if total_batch_bytes + file_size > max_batch_bytes:
            rejected_files.append({
                "filename": clean_filename,
                "reason": f"Aggregate batch size exceeds {settings.MAX_BATCH_SIZE_MB} MB limit.",
            })
            continue
        total_batch_bytes += file_size

        import re as _re
        safe_filename = _re.sub(r"[^a-zA-Z0-9._-]+", "_", clean_filename).strip("._") or "resume_file"
        session_root = os.path.abspath(session_upload_dir)
        save_path = os.path.abspath(os.path.join(session_root, safe_filename))
        if not save_path.startswith(session_root + os.sep):
            rejected_files.append({"filename": clean_filename, "reason": "Invalid file path."})
            continue

        os.makedirs(os.path.dirname(save_path), exist_ok=True)

        with open(save_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        file_tuples.append((save_path, clean_filename))

    if not file_tuples:
        session_obj.status = "FAILED"
        db.commit()
        raise HTTPException(status_code=400, detail="All uploaded files failed security validation.")

    session_obj.total_files = len(file_tuples)
    
    # Store upload history
    history = UploadHistory(
        session_id=session_obj.id,
        recruiter_id=recruiter.id,
        report_name=safe_report_name,
        resume_count=len(file_tuples)
    )
    db.add(history)

    # Log audit
    audit = AuditLog(
        recruiter_id=recruiter.id,
        action=f"Uploaded batch of {len(file_tuples)} resumes for report '{safe_report_name}'"[:100],
        ip_address=(request.client.host if request.client else "127.0.0.1")[:50],
        user_agent=(request.headers.get("user-agent") or "")[:255]
    )
    db.add(audit)
    db.commit()

    background_tasks.add_task(run_bulk_processing, session_obj.id, recruiter.id, file_tuples, job_description)

    return {
        "session_id": session_obj.id,
        "report_name": report_name,
        "total_uploaded": len(file_tuples),
        "rejected_count": len(rejected_files),
        "rejected_files": rejected_files,
        "status": "PROCESSING"
    }

@router.get("/status/{session_id}")
def get_upload_status(session_id: str, recruiter: Recruiter = Depends(get_current_recruiter), db: Session = Depends(get_db)):
    query = db.query(UploadSession).filter(UploadSession.id == session_id)
    if not recruiter.is_admin:
        query = query.filter(UploadSession.recruiter_id == recruiter.id)

    session_obj = query.first()
    if not session_obj:
        raise HTTPException(status_code=404, detail="Upload session not found.")

    progress_pct = round((session_obj.processed_files / session_obj.total_files * 100), 1) if session_obj.total_files > 0 else 100.0

    return {
        "session_id": session_obj.id,
        "report_name": session_obj.report_name,
        "total_files": session_obj.total_files,
        "processed_files": session_obj.processed_files,
        "failed_files": session_obj.failed_files or 0,
        "file_errors": session_obj.file_errors or [],
        "progress_percentage": progress_pct,
        "status": session_obj.status
    }

@router.post("/reanalyze/{session_id}")
def reanalyze_session(
    session_id: str,
    background_tasks: BackgroundTasks,
    job_description: Optional[str] = Form(None),
    recruiter: Recruiter = Depends(get_current_recruiter),
    db: Session = Depends(get_db)
):
    session_obj = db.query(UploadSession).filter(
        UploadSession.id == session_id,
        UploadSession.recruiter_id == recruiter.id
    ).first()

    if not session_obj:
        session_obj = db.query(UploadSession).filter(
            UploadSession.recruiter_id == recruiter.id
        ).order_by(UploadSession.created_at.desc()).first()

    if not session_obj:
        raise HTTPException(status_code=404, detail="No resume session found to re-analyze.")

    target_jd = job_description if (job_description and job_description.strip()) else session_obj.job_description

    session_obj.processed_files = 0
    session_obj.status = "PROCESSING"
    if target_jd:
        session_obj.job_description = target_jd
    db.commit()

    background_tasks.add_task(run_reanalyze_processing, session_obj.id, target_jd or "")

    return {
        "session_id": session_obj.id,
        "status": "PROCESSING",
        "message": "Re-analysis started in background."
    }
