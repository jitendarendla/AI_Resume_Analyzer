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
    extract_technology_title,
    extract_email_from_text,
    extract_phone_from_text,
    extract_all_skills_comprehensively
)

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


def generate_excel_report(report_name: str, candidate_data: list[dict]) -> str:
    safe_base = re.sub(r"[^a-zA-Z0-9._-]+", "_", (report_name or "Resume_Report")).strip("._") or "Resume_Report"
    filename = f"{safe_base[:80]}_{int(datetime.now().timestamp())}_{uuid.uuid4().hex[:6]}.xlsx"
    reports_root = os.path.abspath(settings.REPORTS_DIR)
    filepath = os.path.abspath(os.path.join(reports_root, filename))
    if not filepath.startswith(reports_root + os.sep):
        raise ValueError("Invalid report output path.")

    rows = []
    for idx, item in enumerate(candidate_data, start=1):
        raw_name = item.get("name") or "Candidate"
        raw_text = item.get("raw_text") or ""
        email = item.get("email") or (extract_email_from_text(raw_text) if raw_text else "")
        phone = item.get("phone") or (extract_phone_from_text(raw_text) if raw_text else "")
        resume_file = item.get("file_name") or item.get("resume_file") or ""
        raw_loc = item.get("location") or ""
        skills_raw = item.get("skills") or []

        try:
            comp_skills = extract_all_skills_comprehensively(raw_text) if raw_text else []
        except Exception:
            comp_skills = []

        # Sanitize skills_raw to flat strings list to prevent unhashable dict/list TypeError
        flat_skills = []
        if isinstance(skills_raw, list):
            for s in skills_raw:
                if isinstance(s, str) and s.strip():
                    flat_skills.append(s.strip())
                elif isinstance(s, (dict, list)):
                    flat_skills.extend([str(v).strip() for v in (s.values() if isinstance(s, dict) else s) if str(v).strip()])
                elif s:
                    flat_skills.append(str(s).strip())
        elif isinstance(skills_raw, str) and skills_raw.strip():
            flat_skills = [s.strip() for s in skills_raw.split(",") if s.strip()]

        all_skills = list(dict.fromkeys(flat_skills + comp_skills))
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
            tech_title = extract_technology_title(raw_text, resume_file, all_skills)
        except Exception:
            tech_title = ""

        rows.append({
            "S.No": idx,
            "Candidate Name": _sanitize_excel_cell(clean_name, 200),
            "Email ID": _sanitize_excel_cell(email, 255),
            "Phone Number": _sanitize_excel_cell(phone, 100),
            "Location": _sanitize_excel_cell(clean_loc, 200),
            "Technology/Title": _sanitize_excel_cell(tech_title, 255),
            "Skills": _sanitize_excel_cell(skills_str),
        })

    if not rows:
        rows.append({
            "S.No": 1,
            "Candidate Name": "N/A",
            "Email ID": "N/A",
            "Phone Number": "N/A",
            "Location": "N/A",
            "Technology/Title": "N/A",
            "Skills": "N/A"
        })

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Candidate Summary"

    # Show gridlines
    ws.views.sheetView[0].showGridLines = True

    # Freeze header row
    ws.freeze_panes = "A2"

    # Premium Style System (Executive Navy Theme)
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
        bottom=Side(style="thin", color="E2E8F0")
    )

    header_border = Border(
        left=Side(style="thin", color="1E293B"),
        right=Side(style="thin", color="1E293B"),
        top=Side(style="medium", color="0F172A"),
        bottom=Side(style="medium", color="0284C7")
    )

    headers = ["S.No", "Candidate Name", "Email ID", "Phone Number", "Location", "Technology/Title", "Skills"]
    ws.append(headers)
    ws.row_dimensions[1].height = 34

    for col_num, header_name in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col_num)
        cell.fill = header_fill
        cell.font = header_font
        cell.border = header_border
        cell.alignment = Alignment(horizontal="center", vertical="center")

    for row_idx, row_data in enumerate(rows, start=2):
        ws.append([
            row_data["S.No"],
            row_data["Candidate Name"],
            row_data["Email ID"],
            row_data["Phone Number"],
            row_data["Location"],
            row_data["Technology/Title"],
            row_data["Skills"]
        ])
        ws.row_dimensions[row_idx].height = 28
        fill = even_row_fill if row_idx % 2 == 0 else odd_row_fill

        for col_num in range(1, 8):
            cell = ws.cell(row=row_idx, column=col_num)
            cell.fill = fill
            cell.border = thin_border
            
            if col_num == 1:  # S.No
                cell.alignment = Alignment(horizontal="center", vertical="center")
                cell.font = data_font
            elif col_num == 2:  # Candidate Name
                cell.alignment = Alignment(horizontal="left", vertical="center")
                cell.font = name_font
            elif col_num == 3:  # Email ID
                cell.alignment = Alignment(horizontal="left", vertical="center")
                cell.font = email_font if "@" in str(cell.value) else data_font
            elif col_num in [4, 5]:  # Phone, Location
                cell.alignment = Alignment(horizontal="center", vertical="center")
                cell.font = data_font
            elif col_num == 6:  # Technology/Title
                cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
                cell.font = title_font
            elif col_num == 7:  # Skills
                cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
                cell.font = skills_font

    # Set explicit column widths for beautiful layout
    col_widths = {
        "A": 9,   # S.No
        "B": 28,  # Candidate Name
        "C": 32,  # Email ID
        "D": 18,  # Phone Number
        "E": 24,  # Location
        "F": 34,  # Technology/Title
        "G": 65   # Skills
    }

    for col_letter, width in col_widths.items():
        ws.column_dimensions[col_letter].width = width

    os.makedirs(settings.REPORTS_DIR, exist_ok=True)
    wb.save(filepath)
    return filepath
