import os
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc, asc

from app.core.config import settings
from app.core.database import get_db
from app.core.dependencies import get_current_recruiter
from app.models.models import Recruiter, Candidate, CandidateMatch, UploadSession, UploadHistory, AuditLog
from app.schemas.schemas import CandidateResponse, CandidateEvaluationSchema, CandidateMatchSchema
from app.services.parser_service import (
    clean_candidate_name,
    clean_candidate_location,
    detect_candidate_domain_and_title,
    extract_email_from_text,
    extract_phone_from_text,
    extract_all_skills_comprehensively,
    extract_rule_based_details,
    extract_department_and_student_status,
    extract_experience_years,
)
from app.services.evaluation_service import evaluate_candidate_profile
from app.services.matching_service import calculate_ats_score

router = APIRouter(prefix="/api/analysis", tags=["Candidate Analysis"])

def _enrich_candidate_response(cand: Candidate, ranking: int = 0) -> CandidateResponse:
    """Apply consistent on-read field normalization, recovery, and evaluation hydration."""
    cand_dict = CandidateResponse.model_validate(cand)
    raw_text = cand.raw_text or ""
    resolved_email = cand.email or extract_email_from_text(raw_text)
    resolved_phone = cand.phone or extract_phone_from_text(raw_text)
    resolved_skills = list(
        dict.fromkeys((cand.skills or []) + (extract_all_skills_comprehensively(raw_text) if raw_text else []))
    )

    cand_dict.name = clean_candidate_name(cand.name, cand.file_name, resolved_email, raw_text)
    cand_dict.email = resolved_email
    cand_dict.phone = resolved_phone
    cand_dict.location = clean_candidate_location(cand.location, raw_text, candidate_name=cand_dict.name)
    cand_dict.skills = resolved_skills

    detected_domain, detected_title = detect_candidate_domain_and_title(
        raw_text, cand.file_name, resolved_skills, cand.education or ""
    )
    domain = cand.domain if (cand.domain and cand.domain != "General") else detected_domain
    role_title = cand.role_title if (cand.role_title and cand.role_title not in ("Candidate", "Software Engineer")) else detected_title

    cand_dict.domain = domain
    cand_dict.role_title = role_title
    cand_dict.technology_title = role_title
    cand_dict.raw_text = raw_text[:25000] if raw_text else ""

    # Correct previously stored experience_years that accidentally counted studying/education dates
    if raw_text:
        is_student_now, dept_now = extract_department_and_student_status(
            education=cand.education or "",
            raw_text=raw_text,
            experience_years=0.0,
            domain=domain,
        )
        recomputed_exp = extract_experience_years(raw_text)
        if is_student_now and recomputed_exp == 0.0 and (cand.experience_years or 0.0) > 0.0:
            cand_dict.experience_years = 0.0
            cand_dict.evaluation = CandidateEvaluationSchema.model_validate(
                evaluate_candidate_profile(
                    {
                        "skills": resolved_skills,
                        "soft_skills": cand.soft_skills or [],
                        "education": cand.education or "",
                        "experience_years": 0.0,
                        "certifications": cand.certifications or [],
                        "projects": cand.projects or [],
                        "internships": cand.internships or [],
                        "achievements": cand.achievements or [],
                        "domain": domain,
                    },
                    raw_text,
                )
            )

    if not cand_dict.evaluation or not cand_dict.evaluation.parameter_scores:
        parsed_fallback = extract_rule_based_details(raw_text, cand.file_name) if raw_text else {}
        parsed_payload = {
            "skills": resolved_skills,
            "soft_skills": cand.soft_skills or parsed_fallback.get("soft_skills") or [],
            "education": cand.education or parsed_fallback.get("education") or "",
            "experience_years": cand.experience_years or parsed_fallback.get("experience_years") or 0.0,
            "certifications": cand.certifications or parsed_fallback.get("certifications") or [],
            "projects": cand.projects or parsed_fallback.get("projects") or [],
            "internships": cand.internships or parsed_fallback.get("internships") or [],
            "achievements": cand.achievements or parsed_fallback.get("achievements") or [],
            "domain": domain,
        }
        cand_dict.internships = parsed_payload["internships"]
        cand_dict.achievements = parsed_payload["achievements"]
        cand_dict.soft_skills = parsed_payload["soft_skills"]
        cand_dict.evaluation = CandidateEvaluationSchema.model_validate(
            evaluate_candidate_profile(parsed_payload, raw_text)
        )
    elif not cand_dict.evaluation.department:
        is_student, dept = extract_department_and_student_status(
            education=cand.education or "",
            raw_text=raw_text,
            experience_years=cand.experience_years or 0.0,
            domain=domain,
        )
        cand_dict.evaluation.is_student = is_student
        cand_dict.evaluation.department = dept

    if cand_dict.match is None or (
        cand_dict.evaluation
        and cand_dict.match.ats_score == cand_dict.evaluation.overall_score
    ):
        jd_text = ""
        try:
            jd_text = (cand.session.job_description or "") if cand.session else ""
        except Exception:
            jd_text = ""
        ats_payload = {
            "email": resolved_email,
            "phone": resolved_phone,
            "location": cand_dict.location,
            "linkedin": cand_dict.linkedin,
            "github": cand_dict.github,
            "education": cand_dict.education,
            "experience_years": cand_dict.experience_years,
            "internships": cand_dict.internships,
            "projects": cand_dict.projects,
            "certifications": cand_dict.certifications,
        }
        ats_sc, sk_pct, m_sk, miss_sk = calculate_ats_score(
            resolved_skills, raw_text, jd_text, parsed_data=ats_payload
        )
        if cand_dict.match is None:
            cand_dict.match = CandidateMatchSchema(
                ats_score=ats_sc,
                skill_match_pct=sk_pct,
                matched_skills=m_sk,
                missing_skills=miss_sk,
                ranking=ranking if ranking > 0 else 0,
            )
        elif not jd_text.strip():
            cand_dict.match.ats_score = ats_sc

    if cand_dict.match and ranking > 0:
        cand_dict.match.ranking = ranking
    return cand_dict


@router.get("/candidates", response_model=dict)
def get_candidates(
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=5000),
    search: Optional[str] = Query(None),
    min_score: float = Query(0.0),
    min_ats_score: float = Query(0.0),
    report_name: Optional[str] = Query(None),
    domain: Optional[str] = Query(None),
    sort_by: str = Query("overall_score"),
    sort_order: str = Query("desc"),
    recruiter: Recruiter = Depends(get_current_recruiter),
    db: Session = Depends(get_db)
):
    query = db.query(Candidate).filter(Candidate.recruiter_id == recruiter.id)
    joined_match = False

    if report_name and report_name.strip() and report_name != "All Folders":
        sessions = db.query(UploadSession.id).filter(
            UploadSession.recruiter_id == recruiter.id,
            UploadSession.report_name == report_name
        ).all()
        histories = db.query(UploadHistory.session_id).filter(
            UploadHistory.recruiter_id == recruiter.id,
            UploadHistory.report_name == report_name
        ).all()
        hist_ids_raw = db.query(UploadHistory.id).filter(
            UploadHistory.recruiter_id == recruiter.id,
            UploadHistory.report_name == report_name
        ).all()
        
        s_ids = [s[0] for s in sessions if s[0]]
        h_ids = [h[0] for h in histories if h[0]]
        hist_ids = [hi[0] for hi in hist_ids_raw if hi[0]]
        
        all_ids = list(set(s_ids + h_ids + hist_ids))
        if all_ids:
            query = query.filter(Candidate.session_id.in_(all_ids))

    if domain and domain.strip() and domain != "All Fields":
        query = query.filter(Candidate.domain == domain.strip())

    if search and search.strip():
        s = f"%{search.strip().lower()}%"
        query = query.filter(
            or_(
                Candidate.name.ilike(s),
                Candidate.email.ilike(s),
                Candidate.phone.ilike(s),
                Candidate.education.ilike(s),
                Candidate.domain.ilike(s),
                Candidate.role_title.ilike(s),
                Candidate.raw_text.ilike(s)
            )
        )

    # Filter by min ATS score
    if min_ats_score > 0:
        query = query.join(CandidateMatch).filter(CandidateMatch.ats_score >= min_ats_score)
        joined_match = True

    # Sorting
    if sort_by in ["ats_score", "match_pct"]:
        if not joined_match:
            query = query.outerjoin(CandidateMatch)
            joined_match = True
        order_col = CandidateMatch.ats_score if sort_by == "ats_score" else CandidateMatch.skill_match_pct
    elif sort_by == "name":
        order_col = Candidate.name
    elif sort_by == "experience":
        order_col = Candidate.experience_years
    else:
        order_col = Candidate.created_at

    if sort_order == "desc":
        query = query.order_by(desc(order_col))
    else:
        query = query.order_by(asc(order_col))

    min_overall_filter = min_score if min_score > 0 else 0.0
    if sort_by == "overall_score" or min_overall_filter > 0:
        all_candidates = query.all()
        enriched = [_enrich_candidate_response(cand) for cand in all_candidates]
        if min_overall_filter > 0:
            enriched = [
                c for c in enriched
                if (c.evaluation.overall_score if c.evaluation else 0.0) >= min_overall_filter
            ]
        if sort_by == "overall_score":
            enriched.sort(
                key=lambda c: c.evaluation.overall_score if c.evaluation else 0.0,
                reverse=(sort_order == "desc"),
            )
        total = len(enriched)
        page_slice = enriched[(page - 1) * limit : page * limit]
        for idx, item in enumerate(page_slice, start=(page - 1) * limit + 1):
            if item.match:
                item.match.ranking = idx
        results = page_slice
    else:
        total = query.count()
        candidates = query.offset((page - 1) * limit).limit(limit).all()
        results = [
            _enrich_candidate_response(cand, ranking=idx)
            for idx, cand in enumerate(candidates, start=(page - 1) * limit + 1)
        ]

    return {
        "total": total,
        "page": page,
        "limit": limit,
        "total_pages": (total + limit - 1) // limit if limit > 0 else 1,
        "total_count": total,
        "candidates": results
    }

@router.get("/candidates/{candidate_id}", response_model=CandidateResponse)
def get_candidate_details(
    candidate_id: str,
    recruiter: Recruiter = Depends(get_current_recruiter),
    db: Session = Depends(get_db)
):
    candidate = db.query(Candidate).filter(
        Candidate.id == candidate_id,
        Candidate.recruiter_id == recruiter.id
    ).first()

    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found.")

    return _enrich_candidate_response(candidate)


@router.delete("/candidates/{candidate_id}")
def delete_candidate(
    candidate_id: str,
    req: Request,
    recruiter: Recruiter = Depends(get_current_recruiter),
    db: Session = Depends(get_db)
):
    """Delete a candidate record and its uploaded resume file (subject deletion / data hygiene)."""
    candidate = db.query(Candidate).filter(
        Candidate.id == candidate_id,
        Candidate.recruiter_id == recruiter.id
    ).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found.")

    if candidate.file_path:
        uploads_root = os.path.abspath(settings.UPLOAD_DIR)
        abs_file = os.path.abspath(candidate.file_path)
        if abs_file.startswith(uploads_root + os.sep) and os.path.exists(abs_file):
            try:
                os.remove(abs_file)
            except OSError:
                pass

    db.delete(candidate)
    db.add(AuditLog(
        recruiter_id=recruiter.id,
        action=f"Deleted candidate record {candidate_id}"[:100],
        ip_address=(req.client.host if req.client else "127.0.0.1")[:50],
        user_agent=(req.headers.get("user-agent") or "")[:255],
    ))
    db.commit()
    return {"message": "Candidate record deleted."}
