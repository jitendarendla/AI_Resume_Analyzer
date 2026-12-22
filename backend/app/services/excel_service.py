import os
import re
import uuid
from datetime import datetime
import openpyxl
from openpyxl.cell.cell import ILLEGAL_CHARACTERS_RE
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from app.core.config import settings
from app.services.parser_service import (
    clean_candidate_name,
    clean_candidate_location,
    detect_candidate_domain_and_title,
    extract_email_from_text,
    extract_phone_from_text,
    extract_rule_based_details,
    extract_all_skills_comprehensively,
)
from app.services.evaluation_service import evaluate_candidate_profile
from app.services.matching_service import calculate_ats_score

def _sanitize_excel_cell(value: object, max_len: int = 32000) -> str:
    """Strip OpenPyXL-illegal XML control characters and clamp cell text for Excel."""
    if value is None:
        return ""
    text = str(value).encode("utf-8", errors="ignore").decode("utf-8", errors="ignore")
    text = ILLEGAL_CHARACTERS_RE.sub("", text).replace("\x7f", "")
    text = text.strip()
    if text.startswith("="):
        text = "'" + text
    if len(text) > max_len:
        text = text[: max_len - 3] + "..."
    return text

def _flatten_skills(skills_raw) -> list[str]:
    flat = []
    if isinstance(skills_raw, list):
        for s in skills_raw:
            if isinstance(s, str) and s.strip():
                flat.append(s.strip())
            elif isinstance(s, (dict, list)):
                vals = s.values() if isinstance(s, dict) else s
                flat.extend([str(v).strip() for v in vals if str(v).strip()])
            elif s:
                flat.append(str(s).strip())
    elif isinstance(skills_raw, str) and skills_raw.strip():
        flat = [s.strip() for s in skills_raw.split(",") if s.strip()]
    return flat

def generate_excel_report(report_name: str, candidate_data: list[dict]) -> str:
    safe_base = re.sub(r"[^a-zA-Z0-9._-]+", "_", (report_name or "Resume_Report")).strip("._") or "Resume_Report"
    filename = f"{safe_base[:80]}_{int(datetime.now().timestamp())}_{uuid.uuid4().hex[:6]}.xlsx"
    reports_root = os.path.abspath(settings.REPORTS_DIR)
    filepath = os.path.abspath(os.path.join(reports_root, filename))
    if not filepath.startswith(reports_root + os.sep):
        raise ValueError("Invalid report output path.")

    summary_rows = []
    eval_rows = []

    for idx, item in enumerate(candidate_data, start=1):
        raw_name = item.get("name") or "Candidate"
        raw_text = item.get("raw_text") or ""
        email = item.get("email") or (extract_email_from_text(raw_text) if raw_text else "")
        phone = item.get("phone") or (extract_phone_from_text(raw_text) if raw_text else "")
        resume_file = item.get("file_name") or item.get("resume_file") or ""
        raw_loc = item.get("location") or ""
        education = item.get("education") or ""

        try:
            comp_skills = extract_all_skills_comprehensively(raw_text) if raw_text else []
        except Exception:
            comp_skills = []

        all_skills = list(dict.fromkeys(_flatten_skills(item.get("skills") or []) + comp_skills))
        skills_str = ", ".join([str(s) for s in all_skills if str(s).strip()])

        try:
            clean_name = clean_candidate_name(raw_name, resume_file, email, raw_text)
        except Exception:
            clean_name = str(raw_name)
        try:
            clean_loc = clean_candidate_location(raw_loc, raw_text, candidate_name=clean_name)
        except Exception:
            clean_loc = str(raw_loc)
        try:
            detected_domain, detected_title = detect_candidate_domain_and_title(raw_text, resume_file, all_skills, education)
        except Exception:
            detected_domain, detected_title = "General", "Candidate"

        domain = item.get("domain") if (item.get("domain") and item.get("domain") != "General") else detected_domain
        role_title = item.get("role_title") if (item.get("role_title") and item.get("role_title") not in ("Candidate", "Software Engineer")) else detected_title

        evaluation = item.get("evaluation") or {}
        if not evaluation or not evaluation.get("parameter_scores"):
            rule_fallback = extract_rule_based_details(raw_text, resume_file) if raw_text else {}
            parsed_payload = {
                "skills": all_skills,
                "soft_skills": item.get("soft_skills") or rule_fallback.get("soft_skills") or [],
                "education": education or rule_fallback.get("education") or "",
                "experience_years": float(item.get("experience_years") or rule_fallback.get("experience_years") or 0.0),
                "certifications": item.get("certifications") or rule_fallback.get("certifications") or [],
                "projects": item.get("projects") or rule_fallback.get("projects") or [],
                "internships": item.get("internships") or rule_fallback.get("internships") or [],
                "achievements": item.get("achievements") or rule_fallback.get("achievements") or [],
                "domain": domain,
            }
            evaluation = evaluate_candidate_profile(parsed_payload, raw_text)

        param_map = {p["code"]: p["score"] for p in evaluation.get("parameter_scores", [])}
        overall_score = evaluation.get("overall_score", 0.0)
        grade = evaluation.get("grade", "N/A")
        ats_score = item.get("ats_score")
        if ats_score is None and isinstance(item.get("match"), dict):
            ats_score = item["match"].get("ats_score")
        if ats_score is None:
            ats_score, _, _, _ = calculate_ats_score(
                all_skills,
                raw_text,
                "",
                parsed_data={
                    "email": email,
                    "phone": phone,
                    "location": clean_loc,
                    "education": education,
                    "experience_years": item.get("experience_years") or 0.0,
                    "internships": item.get("internships") or [],
                    "projects": item.get("projects") or [],
                    "certifications": item.get("certifications") or [],
                },
            )
        advice_str = " | ".join(evaluation.get("overall_advice", []))
        proj_str = " | ".join([
            f"{p['title']} ({', '.join(p.get('skills_gained', [])[:3])})"
            for p in evaluation.get("project_suggestions", [])
        ])

        if evaluation.get("is_student") and evaluation.get("department"):
            qual_display = f"Department: {evaluation['department']}"
        else:
            qual_display = education or evaluation.get("qualification_level", "N/A")

        summary_rows.append([
            idx,
            _sanitize_excel_cell(clean_name, 200),
            _sanitize_excel_cell(email, 255),
            _sanitize_excel_cell(phone, 100),
            _sanitize_excel_cell(clean_loc, 200),
            _sanitize_excel_cell(role_title, 200),
            _sanitize_excel_cell(skills_str),
            _sanitize_excel_cell(domain, 120),
            _sanitize_excel_cell(qual_display, 255),
            _sanitize_excel_cell(f"{ats_score}%", 40),
            _sanitize_excel_cell(f"{overall_score}% ({grade})", 60),
        ])

        eval_rows.append([
            idx,
            _sanitize_excel_cell(clean_name, 200),
            _sanitize_excel_cell(domain, 120),
            _sanitize_excel_cell(qual_display, 255),
            ats_score,
            overall_score,
            param_map.get("02", 0.0),
            param_map.get("03", 0.0),
            param_map.get("04", 0.0),
            param_map.get("05", 0.0),
            param_map.get("06", 0.0),
            param_map.get("07", 0.0),
            param_map.get("08", 0.0),
            _sanitize_excel_cell(advice_str or "Strong overall profile."),
            _sanitize_excel_cell(proj_str or "No additional projects required."),
        ])

    if not summary_rows:
        summary_rows.append([1, "N/A", "N/A", "N/A", "N/A", "N/A", "N/A", "N/A", "N/A", "N/A", "N/A"])
        eval_rows.append([1, "N/A", "N/A", "N/A", 0, 0, 0, 0, 0, 0, 0, 0, 0, "N/A", "N/A"])

    wb = openpyxl.Workbook()

    header_fill = PatternFill(start_color="0F172A", end_color="0F172A", fill_type="solid")
    header_font = Font(name="Segoe UI", size=11, bold=True, color="FFFFFF")
    even_row_fill = PatternFill(start_color="FFFFFF", end_color="FFFFFF", fill_type="solid")
    odd_row_fill = PatternFill(start_color="F8FAFC", end_color="F8FAFC", fill_type="solid")
    name_font = Font(name="Segoe UI", size=10.5, bold=True, color="0F172A")
    title_font = Font(name="Segoe UI", size=10, bold=True, color="0369A1")
    email_font = Font(name="Segoe UI", size=10, color="2563EB", underline="single")
    data_font = Font(name="Segoe UI", size=10, color="1E293B")
    skills_font = Font(name="Segoe UI", size=9.5, color="334155")

    thin_border = Border(
        left=Side(style="thin", color="E2E8F0"),
        right=Side(style="thin", color="E2E8F0"),
        top=Side(style="thin", color="E2E8F0"),
        bottom=Side(style="thin", color="E2E8F0"),
    )
    header_border = Border(
        left=Side(style="thin", color="1E293B"),
        right=Side(style="thin", color="1E293B"),
        top=Side(style="medium", color="0F172A"),
        bottom=Side(style="medium", color="0284C7"),
    )

    ws = wb.active
    ws.title = "Candidate Summary"
    ws.views.sheetView[0].showGridLines = True
    ws.freeze_panes = "A2"

    summary_headers = [
        "S.No", "Candidate Name", "Email ID", "Phone Number", "Location",
        "Technology/Title", "Skills", "Field / Domain", "Qualification", "ATS Score", "Overall Score"
    ]
    ws.append(summary_headers)
    ws.row_dimensions[1].height = 34
    for col_num in range(1, len(summary_headers) + 1):
        cell = ws.cell(row=1, column=col_num)
        cell.fill = header_fill
        cell.font = header_font
        cell.border = header_border
        cell.alignment = Alignment(horizontal="center", vertical="center")

    for row_idx, r_data in enumerate(summary_rows, start=2):
        ws.append(r_data)
        ws.row_dimensions[row_idx].height = 30
        fill = even_row_fill if row_idx % 2 == 0 else odd_row_fill
        for col_num in range(1, len(summary_headers) + 1):
            cell = ws.cell(row=row_idx, column=col_num)
            cell.fill = fill
            cell.border = thin_border
            if col_num in (1, 4, 5, 10, 11):
                cell.alignment = Alignment(horizontal="center", vertical="center")
                cell.font = title_font if col_num in (10, 11) else data_font
            elif col_num == 2:
                cell.alignment = Alignment(horizontal="left", vertical="center")
                cell.font = name_font
            elif col_num == 3:
                cell.alignment = Alignment(horizontal="left", vertical="center")
                cell.font = email_font if "@" in str(cell.value) else data_font
            elif col_num in (6, 8):
                cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
                cell.font = title_font
            else:
                cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
                cell.font = skills_font

    for col_letter, width in {
        "A": 8, "B": 26, "C": 30, "D": 18, "E": 22,
        "F": 28, "G": 55, "H": 24, "I": 28, "J": 14, "K": 22,
    }.items():
        ws.column_dimensions[col_letter].width = width

    ws2 = wb.create_sheet(title="Scoring & Advice")
    ws2.views.sheetView[0].showGridLines = True
    ws2.freeze_panes = "A2"

    eval_headers = [
        "S.No", "Candidate Name", "Field / Domain", "Qualification", "ATS Score", "Overall Score",
        "02 Technical/Domain Skills", "03 Education", "04 Projects",
        "05 Internship/Experience", "06 Certifications", "07 Achievements",
        "08 Soft Skills", "Personalized Advice", "Recommended Projects (By Qualification)"
    ]
    ws2.append(eval_headers)
    ws2.row_dimensions[1].height = 36
    for col_num in range(1, len(eval_headers) + 1):
        cell = ws2.cell(row=1, column=col_num)
        cell.fill = header_fill
        cell.font = header_font
        cell.border = header_border
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)

    for row_idx, r_data in enumerate(eval_rows, start=2):
        ws2.append(r_data)
        ws2.row_dimensions[row_idx].height = 54
        fill = even_row_fill if row_idx % 2 == 0 else odd_row_fill
        for col_num in range(1, len(eval_headers) + 1):
            cell = ws2.cell(row=row_idx, column=col_num)
            cell.fill = fill
            cell.border = thin_border
            if col_num == 1 or (5 <= col_num <= 13):
                cell.alignment = Alignment(horizontal="center", vertical="center")
                cell.font = title_font if col_num in (5, 6) else data_font
            elif col_num == 2:
                cell.alignment = Alignment(horizontal="left", vertical="center")
                cell.font = name_font
            else:
                cell.alignment = Alignment(horizontal="left", vertical="top", wrap_text=True)
                cell.font = skills_font

    for col_letter, width in {
        "A": 8, "B": 24, "C": 22, "D": 26, "E": 14, "F": 14,
        "G": 16, "H": 14, "I": 14, "J": 16, "K": 15,
        "L": 15, "M": 14, "N": 55, "O": 60,
    }.items():
        ws2.column_dimensions[col_letter].width = width

    os.makedirs(settings.REPORTS_DIR, exist_ok=True)
    wb.save(filepath)
    return filepath
