import openpyxl
from app.services.parser_service import parse_resume_content
from app.services.evaluation_service import evaluate_candidate_profile
from app.services.matching_service import match_candidate_to_jd
from app.services.excel_service import generate_excel_report


def test_finance_resume_multifield_scoring_and_projects():
    finance_resume = """
    Priya Sharma
    Financial Analyst
    Email: priya.sharma@example.com
    Phone: +91 98765 11223
    Location: Mumbai, India

    Education: B.Com in Accounting & Finance, Mumbai University (CGPA: 8.6)
    Technical Skills: Financial Modeling, Accounting, GST, Tally ERP, Advanced Excel, Reconciliation
    Soft Skills: Communication, Leadership, Analytical Thinking, Stakeholder Management
    Internships:
    - Finance Intern at ABC Advisory (3 months) - assisted with monthly reconciliation and 15% faster reporting
    Certifications:
    - Financial Modeling & Valuation Analyst (FMVA)
    Achievements:
    - Winner of Inter-College Equity Research Competition 2025
    """
    parsed = parse_resume_content(finance_resume, "Priya_Finance_Resume.pdf")
    assert parsed["domain"] == "Finance & Accounting"
    assert parsed["role_title"] != "Software Engineer"
    assert "Financial Modeling" in parsed["skills"]
    assert len(parsed["soft_skills"]) >= 3
    assert len(parsed["internships"]) >= 1
    assert len(parsed["achievements"]) >= 1

    evaluation = evaluate_candidate_profile(parsed, finance_resume)
    codes = [p["code"] for p in evaluation["parameter_scores"]]
    assert codes == ["02", "03", "04", "05", "06", "07", "08"]
    assert sum(p["weight"] for p in evaluation["parameter_scores"]) == 100
    assert 0.0 <= evaluation["overall_score"] <= 100.0
    assert len(evaluation["overall_advice"]) >= 1

    # Qualification-based project recommendations should be Finance-related (no projects listed in resume)
    proj_param = next(p for p in evaluation["parameter_scores"] if p["code"] == "04")
    assert proj_param["score"] < 40.0
    assert len(evaluation["project_suggestions"]) == 3
    proj_titles = " ".join(p["title"].lower() for p in evaluation["project_suggestions"])
    assert any(k in proj_titles for k in ["financial", "gst", "valuation", "ratio", "portfolio"])


def test_healthcare_and_marketing_resumes():
    nurse_resume = """
    Anita Verma
    Registered Nurse
    anita.verma@example.com
    Education: B.Sc Nursing, AIIMS
    Skills: Patient Care, EMR, HIPAA, Triage, Vital Signs
    Soft Skills: Communication, Teamwork, Empathy, Problem Solving
    Certifications: BLS Certification, ACLS
    """
    parsed_nurse = parse_resume_content(nurse_resume, "Anita_Nurse.pdf")
    assert parsed_nurse["domain"] == "Healthcare & Life Sciences"
    assert "Software" not in parsed_nurse["role_title"]
    eval_nurse = evaluate_candidate_profile(parsed_nurse, nurse_resume)
    assert len(eval_nurse["project_suggestions"]) == 3

    mkt_resume = """
    Rohan Mehta
    Marketing Associate
    rohan.mehta@example.com
    Education: MBA in Marketing
    Skills: SEO, Google Ads, Google Analytics, HubSpot, Content Marketing
    Projects:
    - Campus Brand Growth Campaign increased signups by 40%
    """
    parsed_mkt = parse_resume_content(mkt_resume, "Rohan_Marketing.pdf")
    assert parsed_mkt["domain"] == "Marketing & Sales"
    assert len(parsed_mkt["projects"]) >= 1
    eval_mkt = evaluate_candidate_profile(parsed_mkt, mkt_resume)
    assert len(eval_mkt["project_suggestions"]) == 3


def test_matching_and_excel_two_sheets(tmp_path):
    resume_text = """
    Vikram Patel
    Mechanical Engineer
    vikram@example.com
    Education: B.Tech in Mechanical Engineering
    Skills: AutoCAD, SolidWorks, ANSYS, Lean
    Soft Skills: Teamwork, Problem Solving
    Internships: Summer Intern at Tata Motors
    """
    parsed = parse_resume_content(resume_text, "Vikram_Mech.pdf")
    match = match_candidate_to_jd(parsed["skills"], resume_text, "", parsed_data=parsed)
    assert "evaluation" in match
    assert match["ats_score"] > 0.0
    assert match["evaluation"]["overall_score"] > 0.0
    assert match["ats_score"] != match["evaluation"]["overall_score"]

    filepath = generate_excel_report(
        "All Fields Batch",
        [{
            "name": parsed["name"],
            "email": parsed["email"],
            "phone": parsed["phone"],
            "file_name": "Vikram_Mech.pdf",
            "location": parsed["location"],
            "domain": parsed["domain"],
            "role_title": parsed["role_title"],
            "education": parsed["education"],
            "experience_years": parsed["experience_years"],
            "skills": parsed["skills"],
            "soft_skills": parsed["soft_skills"],
            "certifications": parsed["certifications"],
            "projects": parsed["projects"],
            "internships": parsed["internships"],
            "achievements": parsed["achievements"],
            "evaluation": match["evaluation"],
            "raw_text": resume_text,
        }]
    )
    wb = openpyxl.load_workbook(filepath)
    assert "Candidate Summary" in wb.sheetnames
    assert "Scoring & Advice" in wb.sheetnames
    ws2 = wb["Scoring & Advice"]
    headers = [ws2.cell(row=1, column=i).value for i in range(1, 16)]
    assert "ATS Score" in headers
    assert "Overall Score" in headers
    assert "02 Technical/Domain Skills" in headers
    assert "08 Soft Skills" in headers
    assert "Recommended Projects (By Qualification)" in headers


def test_end_to_end_upload_analysis_and_export(tmp_path):
    from fastapi.testclient import TestClient
    from app.main import app

    client = TestClient(app)
    email = "e2e_multifield@example.com"
    password = "Password123!"

    client.post("/api/auth/register", json={
        "name": "E2E Recruiter",
        "email": email,
        "company": "Universal Talent Co",
        "password": password,
    })
    login_res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    resume_bytes = (
        b"Meera Nair\n"
        b"HR Specialist\n"
        b"meera.nair@example.com\n"
        b"Education: MBA in Human Resources\n"
        b"Skills: Recruitment, Talent Acquisition, Onboarding, HRIS, Payroll\n"
        b"Soft Skills: Communication, Empathy, Leadership, Stakeholder Management\n"
        b"Internships: HR Intern at Zenith Corp\n"
    )
    upload_res = client.post(
        "/api/upload/resumes",
        headers=headers,
        data={"report_name": "HR Batch E2E", "job_description": ""},
        files={"files": ("Meera_HR.txt", resume_bytes, "text/plain")},
    )
    assert upload_res.status_code == 200
    session_id = upload_res.json()["session_id"]

    cand_res = client.get("/api/analysis/candidates", headers=headers, params={"report_name": "HR Batch E2E"})
    assert cand_res.status_code == 200
    cands = cand_res.json()["candidates"]
    assert len(cands) >= 1
    meera = cands[0]
    assert meera["domain"] == "HR & Operations"
    assert meera["match"]["ats_score"] > 0
    assert meera["evaluation"]["overall_score"] > 0
    assert len(meera["evaluation"]["parameter_scores"]) == 7
    assert len(meera["evaluation"]["project_suggestions"]) == 3

    export_res = client.get(f"/api/reports/export/{session_id}", headers=headers)
    assert export_res.status_code == 200
    assert export_res.headers["content-type"] == "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"


def test_no_advice_for_perfect_scored_parameters():
    perfect_resume = """
    Dr. Aarav Kapoor
    Principal Scientist
    aarav@example.com
    Education: Ph.D. in Data Science (CGPA: 9.8, Distinction)
    Skills: Python, SQL, Machine Learning, Deep Learning, NLP, TensorFlow, PyTorch, Pandas, Spark, Docker
    Soft Skills: Communication, Leadership, Teamwork, Mentoring, Problem Solving
    Experience: 7 years leading AI teams; improved model accuracy by 25% and reduced latency by 40%
    Projects:
    - Enterprise Search Ranking Engine (25% CTR lift)
    - Real-Time Fraud Scoring Pipeline (40% fewer false positives)
    - Automated Document Extraction System
    Certifications:
    - AWS Machine Learning Specialty
    - Google Cloud Professional ML Engineer
    - DeepLearning.AI Specialization
    Achievements:
    - Winner of National AI Innovation Award 2024
    - Published 4 peer-reviewed papers in IEEE
    - Best Employee of the Year 2025
    """
    parsed = {
        "skills": ["Python", "SQL", "Machine Learning", "Deep Learning", "NLP", "TensorFlow", "PyTorch", "Pandas", "Spark", "Docker"],
        "soft_skills": ["Communication", "Leadership", "Teamwork", "Mentoring", "Problem Solving"],
        "education": "Ph.D. in Data Science (CGPA: 9.8)",
        "experience_years": 7.0,
        "internships": ["7 years leading AI teams"],
        "projects": ["Project 1", "Project 2", "Project 3"],
        "certifications": ["Cert 1", "Cert 2", "Cert 3"],
        "achievements": ["Award 1", "Award 2", "Award 3"],
        "domain": "Data & AI",
    }
    evaluation = evaluate_candidate_profile(parsed, perfect_resume)
    assert evaluation["overall_score"] == 100.0
    for param in evaluation["parameter_scores"]:
        assert param["score"] == 100.0
        assert param["advice"] == ""
    assert evaluation["overall_advice"] == []


def test_student_resume_shows_department_instead_of_qualification():
    student_resume = """
    Rahul Reddy
    rahul.reddy@example.com
    Education:
    Sir Padampat Singhania University 2023 - Present
    B.Tech in Computer Science AI & ML, GPA: 7.115
    Sri Chaitanya Junior College 2021 - 2023
    Skills: Python, SQL, Machine Learning
    """
    parsed = parse_resume_content(student_resume, "Rahul_Student.pdf")
    assert parsed["experience_years"] == 0.0
    evaluation = evaluate_candidate_profile(parsed, student_resume)
    assert evaluation["is_student"] is True
    assert "Computer Science" in evaluation["department"]
    for proj in evaluation["project_suggestions"]:
        assert "department" in proj["why_recommended"].lower()
        assert "qualification" not in proj["why_recommended"].lower()


def test_education_years_not_counted_as_experience():
    student_with_long_study = """
    Sneha Kulkarni
    sneha@example.com
    Education:
    IIT Madras 2022 - Present, B.Tech in Computer Science (4 years degree), GPA: 8.4
    Narayana Junior College 2020 - 2022
    High School 2010 - 2020
    Projects:
    - Personal Expense Tracker
    Skills: Python, SQL
    """
    parsed = parse_resume_content(student_with_long_study, "Sneha_Student.pdf")
    assert parsed["experience_years"] == 0.0
