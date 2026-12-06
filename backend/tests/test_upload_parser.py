import os
import docx
import openpyxl
import pytest
from app.services.parser_service import (
    parse_resume_content,
    extract_text_from_file,
    extract_email_from_text,
    extract_location_from_text,
    clean_candidate_location,
)
from app.services.matching_service import match_candidate_to_jd
from app.services.excel_service import generate_excel_report

def test_resume_parser_extraction():
    text = """
    Jitendar Endla
    Email: jitendarendla@gmail.com
    Phone: +91 98765 43210
    Location: Hyderabad, India
    
    Skills: Python, FastAPI, React, PostgreSQL, Docker, AWS
    Education: Bachelor of Technology in Computer Science
    Experience: 5+ years of experience in software development
    LinkedIn: linkedin.com/in/jitendarendla
    GitHub: github.com/jitendarendla
    Certifications: AWS Certified Developer
    Projects: AI Resume Analyzer Platform
    """
    
    parsed = parse_resume_content(text, "Jitendar_Resume.pdf")
    
    assert parsed["email"] == "jitendarendla@gmail.com"
    assert "Python" in parsed["skills"]
    assert "FastAPI" in parsed["skills"]
    assert parsed["experience_years"] == 5.0

def test_jd_matching_engine():
    cand_skills = ["Python", "FastAPI", "React", "Docker"]
    raw_text = "Experienced software developer in Python, FastAPI, React, and Docker."
    jd_text = "Looking for Senior Engineer with Python, FastAPI, React, PostgreSQL, Docker experience."
    
    match = match_candidate_to_jd(cand_skills, raw_text, jd_text)
    
    assert match["ats_score"] > 50.0
    assert "Python" in match["matched_skills"]

def test_excel_report_generation(tmp_path):
    cand_data = [{
        "name": "Jitendar Endla",
        "email": "jitendarendla@gmail.com",
        "phone": "+91 98765 43210",
        "experience_years": 5.0,
        "education": "B.Tech CS",
        "skills": ["Python", "FastAPI", "React"],
        "match": {
            "ats_score": 85.0,
            "skill_match_pct": 90.0,
            "matched_skills": ["Python", "FastAPI"],
            "missing_skills": ["Docker"]
        },
        "file_name": "resume.pdf",
        "linkedin": "linkedin.com/in/jitendarendla",
        "github": "github.com/jitendarendla",
        "location": "Hyderabad, India"
    }]
    
    filepath = generate_excel_report("Production Batch Report", cand_data)
    assert filepath.endswith(".xlsx")
    assert os.path.exists(filepath)
    os.remove(filepath)


def test_excel_report_sanitizes_control_characters_and_formulas():
    cand_data = [{
        "name": "Ravi\x0bKumar\x0c",
        "email": "ravi\x00@example.com",
        "phone": "=HYPERLINK(\"http://bad.example\")",
        "location": "Bengaluru\x1f, India",
        "skills": ["SAP\x0bAriba", "Procurement\x0c", {"core": "MM"}],
        "raw_text": "Technical Skills: SAP\x0bAriba, S/4HANA\x0c\n=Developer\x00",
        "file_name": "SAP_Arebia\x0b.pdf",
    }]

    filepath = generate_excel_report("SAP Arebia " * 20, cand_data)
    try:
        wb = openpyxl.load_workbook(filepath)
        ws = wb["Candidate Summary"]
        row_vals = [ws.cell(row=2, column=col).value for col in range(1, 8)]
        assert row_vals[0] == 1
        assert "\x0b" not in str(row_vals)
        assert "\x0c" not in str(row_vals)
        assert "\x00" not in str(row_vals)
        assert str(row_vals[3]).startswith("'=")
    finally:
        if os.path.exists(filepath):
            os.remove(filepath)


def test_email_and_location_accuracy_edge_cases():
    # Spaced PDF email, glued suffix, header combined line, and Middle East / US locations
    text1 = """Ahmed Al Mansoor | ahmed.mansoor @ ariba-consulting . saPhone: +966 50 123 4567
SAP Ariba Lead Consultant | Current Location: Riyadh, Saudi Arabia
Skills: SAP Ariba, SAP S/4HANA, P2P, Sourcing, Procurement
"""
    parsed1 = parse_resume_content(text1, "Ahmed_CV.pdf")
    assert parsed1["name"] == "Ahmed Al Mansoor"
    assert parsed1["email"] == "ahmed.mansoor@ariba-consulting.sa"
    assert parsed1["phone"] == "+966 50 123 4567"
    assert parsed1["location"] == "Riyadh, Saudi Arabia"
    assert "SAP Ariba" in parsed1["skills"]

    # Skip noisy comma tech terms and extract real US City, ST further down
    text2 = """Priya Nair
Summary: Proficient in Python, Java and Snowflake, Databricks
Austin, TX | mailto:priya.nair@cloudtech.io | +1 512-555-0192
"""
    assert extract_email_from_text(text2) == "priya.nair@cloudtech.io"
    assert extract_location_from_text(text2) == "Austin, TX"
    assert clean_candidate_location("", text2) == "Austin, TX"


def test_docx_header_extraction_recovers_contact_and_location(tmp_path):
    doc_path = tmp_path / "sap_consultant.docx"
    doc = docx.Document()
    header = doc.sections[0].header
    header.paragraphs[0].text = "Mohammed Tariq | tariq.sap@enterprise.ae | Dubai, UAE"
    doc.add_paragraph("SAP Ariba & MM Consultant with 8+ years of experience.")
    doc.save(str(doc_path))

    extracted_text = extract_text_from_file(str(doc_path))
    parsed = parse_resume_content(extracted_text, "sap_consultant.docx")
    assert parsed["name"] == "Mohammed Tariq"
    assert parsed["email"] == "tariq.sap@enterprise.ae"
    assert parsed["location"] == "Dubai, UAE"

    # Also verify Excel export recovers missing email/location from raw_text
    xlsx_path = generate_excel_report("SAP Check", [{
        "name": "",
        "email": "",
        "phone": "",
        "location": "",
        "skills": [],
        "raw_text": extracted_text,
        "file_name": "sap_consultant.docx",
    }])
    try:
        wb = openpyxl.load_workbook(xlsx_path)
        ws = wb["Candidate Summary"]
        assert ws.cell(row=2, column=2).value == "Mohammed Tariq"
        assert ws.cell(row=2, column=3).value == "tariq.sap@enterprise.ae"
        assert ws.cell(row=2, column=5).value == "Dubai, UAE"
        assert ws.cell(row=2, column=6).value == "SAP Ariba Consultant"
    finally:
        if os.path.exists(xlsx_path):
            os.remove(xlsx_path)


def test_source_text_and_wrapped_email_and_us_locations():
    from app.schemas.schemas import CandidateResponse
    from datetime import datetime, timezone

    raw = """ANDREW E. SWEETING (US Citizen)
\uf0e0andrew.sweeting@
gmail.com | +1 (727) 555-0144 | Clearwater, FL 33755
Senior Systems Engineer IN Cloud Infrastructure
"""
    parsed = parse_resume_content(raw, "Andrew_Sweeting_Resume__.pdf")
    assert parsed["name"] == "Andrew E. Sweeting"
    assert parsed["email"] == "andrew.sweeting@gmail.com"
    assert parsed["location"] == "Clearwater, FL"

    assert extract_location_from_text("Tampa FL 33602") == "Tampa FL 33602"
    assert extract_location_from_text("St. Louis, MO | Java Developer") == "St. Louis, MO"
    assert extract_location_from_text("Nashville, Tennessee") == "Nashville, Tennessee"
    assert extract_location_from_text("Dallas-Fort Worth, TX") == "Dallas-Fort Worth, TX"

    # CandidateResponse must include raw_text for the Source text modal tab
    resp = CandidateResponse(
        id="cand-1",
        session_id="sess-1",
        name=parsed["name"],
        email=parsed["email"],
        phone=parsed["phone"],
        location=parsed["location"],
        technology_title="Senior Systems Engineer",
        skills=parsed["skills"],
        education=parsed["education"],
        experience_years=parsed["experience_years"],
        certifications=[],
        linkedin="",
        github="",
        projects=[],
        file_name="Andrew_Sweeting_Resume__.pdf",
        raw_text=raw,
        created_at=datetime.now(timezone.utc),
    )
    assert "andrew.sweeting@" in resp.raw_text


def test_cleans_word_style_names_leaked_locations_and_acronym_titles():
    from app.services.parser_service import clean_candidate_name, extract_technology_title

    # 1. Rejects Word .doc style 'Default Paragraph Font' and recovers real name
    raw_doc = """Default Paragraph Font
Table Normal
Times New Roman
Madhuri Bhandari   Austin, TX
madhuri.blueariba@gmail.com
Certified Sap Fi Consultant
"""
    clean_name = clean_candidate_name("Default Paragraph Font", "Madhuri_Bhandari_SAP_Ariba.doc", "madhuri.blueariba@gmail.com", raw_doc)
    assert clean_name == "Madhuri Bhandari"

    # 2. Strips leaked names, email domains, and street prefixes from locations
    assert clean_candidate_location("E. Sweeting Houston, Texas", "", candidate_name="Andrew E. Sweeting") == "Houston, Texas"
    assert clean_candidate_location("Madhuri Bhandari Austin, TX", "", candidate_name="Madhuri Bhandari") == "Austin, TX"
    assert clean_candidate_location("Road. Old Bridge, NJ", "") == "Old Bridge, NJ"
    assert clean_candidate_location("Terrace, Miami", "") == "Miami"
    assert clean_candidate_location("Gmail.Com Clarksville, TN", "") == "Clarksville, TN"

    # 3. Cleans titles with acronyms and removes leading punctuation
    assert extract_technology_title("Andrew E. Sweeting\nqa engineer", "resume.pdf", []) == "QA Engineer"
    assert extract_technology_title("Sandhya Rani\n- technical support engineer", "resume.pdf", []) == "Technical Support Engineer"
    assert extract_technology_title("Muhammad Umar\ncertified sap fi consultant", "resume.pdf", []) == "Certified SAP FI Consultant"
