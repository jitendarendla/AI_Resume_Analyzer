import re
from typing import Any

PARAMETER_WEIGHTS = {
    "02": ("Technical / Domain Skills", 25),
    "03": ("Education", 15),
    "04": ("Projects", 15),
    "05": ("Internship / Experience", 20),
    "06": ("Certifications", 10),
    "07": ("Achievements", 5),
    "08": ("Soft Skills", 10),
}

ACTION_COMMUNICATION_VERBS = {
    "led", "managed", "collaborated", "presented", "communicated", "negotiated",
    "coordinated", "mentored", "trained", "resolved", "facilitated", "delivered",
    "designed", "analyzed", "improved", "increased", "reduced", "organized",
    "spearheaded", "executed", "developed", "implemented", "built", "conducted"
}

DOMAIN_CERT_SUGGESTIONS = {
    "Software & IT": "AWS Certified Cloud Practitioner, Microsoft Azure Fundamentals, Meta/Coursera Full-Stack or Python Certification",
    "Data & AI": "Google Data Analytics Certificate, Microsoft Power BI Data Analyst, AWS Machine Learning Specialty",
    "Finance & Accounting": "CFA Level I, CPA/ACCA, Financial Modeling & Valuation Analyst (FMVA), NISM / Tally Prime Certification",
    "Marketing & Sales": "Google Ads & Google Analytics Certification, HubSpot Inbound Marketing, Meta Social Media Marketing Certificate",
    "HR & Operations": "SHRM-CP / HRCI aPHR, Lean Six Sigma Green Belt, PMP / CAPM Project Management",
    "Healthcare & Life Sciences": "BLS / ACLS Certification, HIPAA Compliance, Clinical Research Coordinator (CRC) or Good Clinical Practice (GCP)",
    "Core Engineering": "Autodesk AutoCAD Certified Professional, SolidWorks CSWA/CSWP, Lean Six Sigma, FE / PMP Certification",
    "Design & Media": "Google UX Design Certificate, Adobe Certified Professional (Photoshop/Premiere), HubSpot Content Marketing",
    "Education & Teaching": "TESOL / TEFL, Google Certified Educator, Instructional Design & Curriculum Development Certificate",
    "Legal & Compliance": "Certified Compliance & Ethics Professional (CCEP), Contract Drafting & IP Law Certificate, CIPP/GDPR",
    "General": "Project Management (CAPM/PMP), Business Communication, Excel & Data Literacy Certification",
}

QUALIFICATION_PROJECT_CATALOG = {
    "Finance & Accounting": [
        {
            "title": "3-Statement Financial Model & Company Valuation",
            "difficulty": "Intermediate",
            "why_recommended": "Demonstrates practical corporate finance, forecasting, and valuation readiness for commerce/finance roles.",
            "skills_gained": ["Financial Modeling", "Valuation", "DCF", "Advanced Excel"],
            "deliverable": "Interactive Excel valuation workbook + 2-page equity investment memo",
        },
        {
            "title": "Automated Monthly Expense, GST & Cash-Flow Tracker",
            "difficulty": "Beginner",
            "why_recommended": "Shows hands-on accounting, tax reconciliation, and MIS reporting capability.",
            "skills_gained": ["Accounting", "GST", "Reconciliation", "Pivot Tables"],
            "deliverable": "Automated ledger dashboard with variance and tax summary sheets",
        },
        {
            "title": "Credit Risk & Ratio Analysis Case Study",
            "difficulty": "Intermediate",
            "why_recommended": "Highlights analytical rigor across liquidity, solvency, and profitability ratios.",
            "skills_gained": ["Financial Analysis", "Risk Management", "Forecasting", "Auditing"],
            "deliverable": "Comparative 3-company financial health scorecard presentation",
        },
        {
            "title": "Personal Portfolio & Asset Allocation Backtest",
            "difficulty": "Advanced",
            "why_recommended": "Proves quantitative risk-return evaluation skills for banking and wealth advisory.",
            "skills_gained": ["Portfolio Management", "Risk Management", "Excel", "Reporting"],
            "deliverable": "Risk-adjusted return report (Sharpe ratio & drawdown comparison)",
        },
    ],
    "Marketing & Sales": [
        {
            "title": "End-to-End SEO & Paid Search Campaign Simulation",
            "difficulty": "Beginner",
            "why_recommended": "Bridges marketing theory with measurable traffic, CTR, and conversion optimization.",
            "skills_gained": ["SEO", "Google Ads", "Google Analytics", "Copywriting"],
            "deliverable": "Keyword strategy sheet, ad copy variations, and funnel KPI report",
        },
        {
            "title": "B2B Lead Generation & CRM Funnel Audit",
            "difficulty": "Intermediate",
            "why_recommended": "Shows practical pipeline management and conversion strategy for sales/BD roles.",
            "skills_gained": ["CRM", "HubSpot", "Lead Generation", "B2B Sales"],
            "deliverable": "CRM pipeline stages blueprint with outreach sequence & conversion metrics",
        },
        {
            "title": "Brand Social Growth & Content Calendar Case Study",
            "difficulty": "Beginner",
            "why_recommended": "Demonstrates audience research, brand positioning, and engagement analytics.",
            "skills_gained": ["Social Media Marketing", "Content Marketing", "Brand Management", "Market Research"],
            "deliverable": "30-day multi-channel campaign calendar + competitor benchmark deck",
        },
        {
            "title": "Customer Retention & Email Lifecycle Automation",
            "difficulty": "Intermediate",
            "why_recommended": "Proves ability to improve customer LTV through segmented lifecycle messaging.",
            "skills_gained": ["Email Marketing", "Conversion Optimization", "CRM", "Analytics"],
            "deliverable": "Automated onboarding/win-back email flows with A/B test plan",
        },
    ],
    "HR & Operations": [
        {
            "title": "End-to-End Hiring Funnel & Structured Interview Rubric",
            "difficulty": "Beginner",
            "why_recommended": "Demonstrates practical talent acquisition, screening fairness, and time-to-hire optimization.",
            "skills_gained": ["Recruitment", "Talent Acquisition", "Onboarding", "Stakeholder Management"],
            "deliverable": "Role scorecard template, sourcing tracker, and 30-60-90 day onboarding plan",
        },
        {
            "title": "Inventory & Supply Chain Bottleneck Optimization",
            "difficulty": "Intermediate",
            "why_recommended": "Highlights Lean/Six Sigma process thinking and cost-reduction impact.",
            "skills_gained": ["Supply Chain", "Inventory Management", "Lean", "Six Sigma"],
            "deliverable": "EOQ/safety-stock Excel model + root-cause fishbone analysis report",
        },
        {
            "title": "Employee Engagement & Attrition Dashboard",
            "difficulty": "Intermediate",
            "why_recommended": "Combines people operations with data-driven HR decision-making.",
            "skills_gained": ["HRIS", "Performance Management", "Employee Relations", "Excel"],
            "deliverable": "Retention risk scorecard and action plan for department leads",
        },
    ],
    "Healthcare & Life Sciences": [
        {
            "title": "Clinical Workflow & Patient Triage Quality Audit",
            "difficulty": "Intermediate",
            "why_recommended": "Shows adherence to patient safety standards, documentation accuracy, and process improvement.",
            "skills_gained": ["Patient Care", "EMR", "HIPAA", "Quality Assurance"],
            "deliverable": "Standardized clinical checklist & error-reduction audit summary",
        },
        {
            "title": "Pharmacovigilance & Adverse Event Literature Review",
            "difficulty": "Intermediate",
            "why_recommended": "Demonstrates clinical research rigor and regulatory safety awareness for life-science grads.",
            "skills_gained": ["Clinical Research", "Pharmacovigilance", "GMP", "Documentation"],
            "deliverable": "Structured drug-safety synthesis paper with regulatory reporting workflow",
        },
        {
            "title": "Community Public Health Survey & Outcomes Analysis",
            "difficulty": "Beginner",
            "why_recommended": "Proves ability to gather, analyze, and present real-world health data clearly.",
            "skills_gained": ["Diagnostics", "Data Analysis", "Communication", "Patient Education"],
            "deliverable": "Survey findings report with visual risk-factor breakdown",
        },
    ],
    "Core Engineering": [
        {
            "title": "3D CAD Assembly & Structural/Thermal FEA Study",
            "difficulty": "Intermediate",
            "why_recommended": "Demonstrates core design validation and simulation skills expected in core engineering roles.",
            "skills_gained": ["AutoCAD", "SolidWorks", "ANSYS", "CAD"],
            "deliverable": "Annotated 3D assembly drawings + stress/safety-factor simulation report",
        },
        {
            "title": "Industrial IoT Sensor Monitoring & Automation Prototype",
            "difficulty": "Intermediate",
            "why_recommended": "Bridges hardware/electrical fundamentals with modern smart-manufacturing monitoring.",
            "skills_gained": ["Embedded Systems", "PLC", "MATLAB", "Problem Solving"],
            "deliverable": "System schematic, control logic diagram, and test log report",
        },
        {
            "title": "Lean Manufacturing Line Balancing & Cost Study",
            "difficulty": "Beginner",
            "why_recommended": "Shows practical plant efficiency, cycle-time reduction, and quality engineering skills.",
            "skills_gained": ["Lean", "Quality Assurance", "Operations Management", "CNC"],
            "deliverable": "Time-motion study workbook with before/after throughput metrics",
        },
    ],
    "Data & AI": [
        {
            "title": "End-to-End Business KPI & Forecasting Dashboard",
            "difficulty": "Intermediate",
            "why_recommended": "Proves ability to turn raw messy datasets into executive insights and forecasts.",
            "skills_gained": ["Python", "SQL", "Power BI", "Predictive Analytics"],
            "deliverable": "Interactive BI dashboard + data cleaning notebook and insight brief",
        },
        {
            "title": "Customer Churn Prediction & Explainability Pipeline",
            "difficulty": "Intermediate",
            "why_recommended": "Demonstrates end-to-end ML modeling, validation, and business impact storytelling.",
            "skills_gained": ["Machine Learning", "Scikit-Learn", "Pandas", "Evaluation Metrics"],
            "deliverable": "Trained model repo with precision/recall tradeoffs & retention insights",
        },
        {
            "title": "Domain Document Q&A Assistant (RAG)",
            "difficulty": "Advanced",
            "why_recommended": "Showcases modern generative AI engineering with grounded retrieval.",
            "skills_gained": ["Generative AI", "RAG", "NLP", "FastAPI"],
            "deliverable": "Working Q&A web app with source citation and evaluation tests",
        },
    ],
    "Software & IT": [
        {
            "title": "Role-Based Full-Stack SaaS Application with Auth & Tests",
            "difficulty": "Intermediate",
            "why_recommended": "Demonstrates production engineering skills: API design, auth, database modeling, and testing.",
            "skills_gained": ["React", "FastAPI", "PostgreSQL", "Unit Testing"],
            "deliverable": "Deployed web app + clean GitHub README, architecture diagram, and test suite",
        },
        {
            "title": "Containerized Microservice API with CI/CD Pipeline",
            "difficulty": "Intermediate",
            "why_recommended": "Proves backend reliability, Dockerization, and automated deployment practices.",
            "skills_gained": ["Docker", "REST API", "CI/CD", "Git"],
            "deliverable": "Dockerized service with automated GitHub Actions test & lint workflow",
        },
        {
            "title": "Real-Time Workflow Tracker or Inventory Portal",
            "difficulty": "Beginner",
            "why_recommended": "Ideal foundational project showing CRUD, state management, and responsive UI design.",
            "skills_gained": ["JavaScript", "TypeScript", "SQL", "UI/UX"],
            "deliverable": "Live demo link + clean repository with sample seed data",
        },
    ],
    "Design & Media": [
        {
            "title": "Mobile App UX Redesign Case Study (Research to Prototype)",
            "difficulty": "Intermediate",
            "why_recommended": "Demonstrates user research, wireframing, usability testing, and visual polish.",
            "skills_gained": ["Figma", "UI/UX", "Wireframing", "Prototyping"],
            "deliverable": "Interactive Figma prototype + structured UX case study with before/after metrics",
        },
        {
            "title": "Complete Brand Identity & Multi-Format Campaign Kit",
            "difficulty": "Beginner",
            "why_recommended": "Showcases typography, layout hierarchy, and consistent visual storytelling.",
            "skills_gained": ["Adobe Photoshop", "Illustrator", "Canva", "Brand Management"],
            "deliverable": "Brand guidelines PDF + social, print, and web banner assets",
        },
    ],
    "Education & Teaching": [
        {
            "title": "Outcome-Based Blended Learning Module & Assessment Kit",
            "difficulty": "Beginner",
            "why_recommended": "Demonstrates structured lesson planning, student engagement, and rubric design.",
            "skills_gained": ["Curriculum Design", "Lesson Planning", "E-Learning", "Communication"],
            "deliverable": "4-week unit plan, interactive slide deck, and formative assessment rubric",
        },
        {
            "title": "Student Progress Tracking & Remedial Intervention Study",
            "difficulty": "Intermediate",
            "why_recommended": "Shows data-informed instruction and measurable learning outcome improvement.",
            "skills_gained": ["Classroom Management", "Teaching", "Analytical Thinking", "Mentoring"],
            "deliverable": "Anonymized learning-gap tracker and intervention summary report",
        },
    ],
    "Legal & Compliance": [
        {
            "title": "Commercial SaaS / Vendor Contract Risk Review Playbook",
            "difficulty": "Intermediate",
            "why_recommended": "Demonstrates practical contract drafting, indemnity/IP analysis, and compliance rigor.",
            "skills_gained": ["Contract Drafting", "Compliance", "Legal Research", "Intellectual Property"],
            "deliverable": "Redlined sample agreement + clause-by-clause risk mitigation checklist",
        },
        {
            "title": "GDPR / Data Privacy Compliance Audit Framework",
            "difficulty": "Intermediate",
            "why_recommended": "Proves readiness for corporate legal, privacy, and regulatory governance roles.",
            "skills_gained": ["GDPR", "Compliance", "Documentation", "Risk Management"],
            "deliverable": "Data-mapping template and privacy policy gap audit memo",
        },
    ],
    "General": [
        {
            "title": "Industry Market Research & Process Improvement Case Study",
            "difficulty": "Beginner",
            "why_recommended": "Builds verifiable analytical, structured writing, and stakeholder presentation skills in any field.",
            "skills_gained": ["Research", "Excel", "Presentation", "Problem Solving"],
            "deliverable": "10-slide executive deck + quantified recommendations summary",
        },
        {
            "title": "Cross-Functional Event or Operations Execution Playbook",
            "difficulty": "Beginner",
            "why_recommended": "Demonstrates planning, budgeting, coordination, and leadership outcomes.",
            "skills_gained": ["Project Coordination", "Leadership", "Time Management", "Budgeting"],
            "deliverable": "Project timeline, budget sheet, and post-event impact metrics report",
        },
        {
            "title": "Data-Backed Portfolio & KPI Dashboard in Excel / BI",
            "difficulty": "Intermediate",
            "why_recommended": "Shows modern digital and analytical fluency valued across all industries.",
            "skills_gained": ["Excel", "Data Visualization", "Analytical Thinking", "Communication"],
            "deliverable": "Clean interactive spreadsheet dashboard with written executive insights",
        },
    ],
}

def classify_qualification(education: str, raw_text: str = "") -> tuple[str, float, str]:
    """Classify highest qualification level, base education score (0-100), and label."""
    combined = f"{education or ''} {raw_text[:2000] if raw_text else ''}".lower()

    has_honors = any(k in combined for k in ["cgpa", "gpa", "honors", "honours", "distinction", "first class", "dean's list", "%"])
    bonus = 5.0 if has_honors else 0.0

    if any(k in combined for k in ["ph.d", "phd", "doctorate", "m.d", "mbbs"]):
        return "Doctorate / Medical", 100.0, "Doctorate / Professional Medical Degree"
    if any(k in combined for k in ["mba", "pgdm", "m.tech", "m.e", "m.s", "m.sc", "m.com", "m.a", "mca", "m.pharm", "llm", "master"]):
        return "Postgraduate / Master's", min(100.0, 95.0 + bonus), "Postgraduate / Master's Qualification"
    if any(k in combined for k in ["b.tech", "b.e", "b.sc", "b.com", "bba", "bca", "b.a", "b.pharm", "b.arch", "b.ed", "b.des", "llb", "bds", "bachelor", "degree"]):
        return "Undergraduate / Bachelor's", min(100.0, 78.0 + bonus), "Undergraduate / Bachelor's Qualification"
    if any(k in combined for k in ["diploma", "associate", "polytechnic", "iti"]):
        return "Diploma / Associate", min(100.0, 64.0 + bonus), "Diploma / Associate Qualification"
    if education and education.strip():
        return "Academic Qualification", min(100.0, 58.0 + bonus), education.strip()[:80]
    return "Unspecified", 30.0, "Education Details Not Clearly Listed"

def _score_status(score: float) -> str:
    if score >= 80:
        return "Strong"
    if score >= 60:
        return "Good"
    if score >= 40:
        return "Developing"
    return "Needs Focus"

def _grade_from_score(score: float) -> str:
    if score >= 85:
        return "Excellent"
    if score >= 70:
        return "Strong"
    if score >= 55:
        return "Developing"
    return "Needs Improvement"

def recommend_projects_for_qualification(
    domain: str,
    qualification_level: str,
    education: str,
    skills: list[str],
    existing_projects: list[str],
    missing_skills: list[str] = None,
    is_student: bool = False,
    department: str = "",
) -> list[dict[str, Any]]:
    """Recommend 3-4 tailored projects matching the candidate's qualification, domain, and skill gaps."""
    edu_lower = (education or "").lower()
    target_domain = domain or "General"

    # Refine domain from explicit degree stream if domain is General
    if target_domain == "General":
        if any(k in edu_lower for k in ["b.com", "m.com", "ca", "finance", "accounting", "commerce"]):
            target_domain = "Finance & Accounting"
        elif any(k in edu_lower for k in ["bba", "mba", "marketing"]):
            target_domain = "Marketing & Sales"
        elif any(k in edu_lower for k in ["b.tech", "bca", "mca", "computer", "it", "software"]):
            target_domain = "Software & IT"
        elif any(k in edu_lower for k in ["mechanical", "civil", "electrical", "electronics"]):
            target_domain = "Core Engineering"
        elif any(k in edu_lower for k in ["nursing", "pharma", "mbbs", "biotech", "medical"]):
            target_domain = "Healthcare & Life Sciences"
        elif any(k in edu_lower for k in ["llb", "llm", "law"]):
            target_domain = "Legal & Compliance"
        elif any(k in edu_lower for k in ["b.ed", "education"]):
            target_domain = "Education & Teaching"
        elif any(k in edu_lower for k in ["design", "b.des", "journalism", "media"]):
            target_domain = "Design & Media"

    catalog = list(QUALIFICATION_PROJECT_CATALOG.get(target_domain, []))
    if len(catalog) < 3:
        catalog.extend(QUALIFICATION_PROJECT_CATALOG["General"])

    skills_lower = {s.lower() for s in (skills or [])}
    missing_lower = {s.lower() for s in (missing_skills or [])}
    proj_text = " ".join(existing_projects or []).lower()

    scored_suggestions = []
    for proj in catalog:
        gain_lower = {g.lower() for g in proj["skills_gained"]}
        # Prefer projects teaching skills the candidate doesn't already have or that match JD gaps
        new_skills_count = len(gain_lower - skills_lower)
        gap_overlap = len(gain_lower & missing_lower)
        already_similar = any(word in proj_text for word in proj["title"].lower().split()[:2] if len(word) > 4)
        priority = (gap_overlap * 3) + new_skills_count - (2 if already_similar else 0)

        if is_student:
            dept_label = department or domain or "your"
            qual_note = f"Tailored for {dept_label} department"
        elif department:
            qual_note = f"Tailored for {department} ({qualification_level})"
        elif education:
            qual_note = f"Tailored for your qualification ({education[:55]})"
        else:
            qual_note = f"Tailored for {qualification_level}"

        scored_suggestions.append((
            priority,
            {
                "title": proj["title"],
                "difficulty": proj["difficulty"],
                "why_recommended": f"{qual_note}: {proj['why_recommended']}",
                "skills_gained": proj["skills_gained"],
                "deliverable": proj["deliverable"],
            }
        ))

    scored_suggestions.sort(key=lambda x: x[0], reverse=True)
    return [item[1] for item in scored_suggestions[:3]]

def evaluate_candidate_profile(
    parsed_data: dict,
    raw_text: str = "",
    jd_text: str = "",
    jd_match_pct: float = None,
    missing_skills: list[str] = None,
) -> dict[str, Any]:
    """
    Evaluate a candidate from ANY field across parameters 02..08,
    produce score-driven advice, and suggest qualification-based projects.
    """
    from app.services.parser_service import extract_department_and_student_status

    skills = parsed_data.get("skills") or []
    soft_skills = parsed_data.get("soft_skills") or []
    education = parsed_data.get("education") or ""
    projects = parsed_data.get("projects") or []
    internships = parsed_data.get("internships") or []
    experience_years = float(parsed_data.get("experience_years") or 0.0)
    certifications = parsed_data.get("certifications") or []
    achievements = parsed_data.get("achievements") or []
    domain = parsed_data.get("domain") or "General"
    is_student, department = extract_department_and_student_status(
        education=education,
        raw_text=raw_text,
        experience_years=experience_years,
        domain=domain,
    )

    text_lower = (raw_text or "").lower()
    metrics_hits = len(re.findall(r'\b\d+(?:\.\d+)?%|\$\d+|₹\d+|\b\d+\+\b', raw_text or ""))
    action_hits = sum(1 for v in ACTION_COMMUNICATION_VERBS if re.search(r'\b' + v + r'\b', text_lower))

    # 02: Technical / Domain Skills (25%)
    n_skills = len(skills)
    if n_skills >= 10:
        skills_score = 100.0
    elif n_skills >= 6:
        skills_score = 80.0
    elif n_skills >= 3:
        skills_score = 62.0
    elif n_skills >= 1:
        skills_score = 42.0
    else:
        skills_score = 18.0
    if jd_text and jd_match_pct is not None:
        skills_score = round((skills_score * 0.55) + (jd_match_pct * 0.45), 1)

    if skills_score >= 100.0:
        skills_advice = ""
    elif skills_score >= 80:
        skills_advice = f"Strong {domain} skill coverage ({n_skills} skills detected). Keep your top 6-8 core skills prominent near the top of the resume."
    elif missing_skills:
        skills_advice = f"Build or highlight key missing skills ({', '.join(missing_skills[:4])}) and group skills clearly by category."
    else:
        skills_advice = f"Add a clear 'Core / Technical Skills' section listing 6-10 specific tools, methods, and competencies relevant to {domain}."

    # 03: Education (15%)
    qual_level, edu_score, qual_evidence = classify_qualification(education, raw_text)
    if edu_score >= 100.0:
        edu_advice = ""
    elif edu_score >= 80:
        edu_advice = "Education credentials are well-represented. Include relevant coursework or honors if applying as an early-career candidate."
    else:
        edu_advice = "List your highest degree/diploma, institution name, graduation year, and key coursework or academic score clearly."

    # 04: Projects (15%)
    n_proj = len(projects)
    if n_proj >= 3:
        proj_score = 100.0
    elif n_proj == 2:
        proj_score = 74.0
    elif n_proj == 1:
        proj_score = 55.0
    else:
        proj_score = 20.0
    if n_proj > 0 and metrics_hits >= 2:
        proj_score = min(100.0, proj_score + 8.0)

    if proj_score >= 100.0:
        proj_advice = ""
    elif proj_score >= 75:
        proj_advice = "Great project portfolio. Make sure each project bullet states the problem solved, tools used, and measurable outcome."
    else:
        proj_advice = "Add 2-3 qualification-aligned projects (see recommended projects below) with clear outcomes and tools used."

    # 05: Internship / Experience (20%)
    n_intern = len(internships)
    if experience_years >= 5:
        exp_score = 100.0
    elif experience_years >= 2:
        exp_score = 84.0
    elif experience_years >= 1:
        exp_score = 74.0
    elif experience_years > 0 or n_intern >= 2:
        exp_score = 68.0
    elif n_intern == 1:
        exp_score = 56.0
    else:
        exp_score = 22.0
    if (experience_years > 0 or n_intern > 0) and metrics_hits >= 2:
        exp_score = min(100.0, exp_score + 5.0)

    if exp_score >= 100.0:
        exp_advice = ""
    elif exp_score >= 75:
        exp_advice = "Solid practical experience. Strengthen impact by starting bullets with action verbs and quantifying results (%, time saved, revenue/volume)."
    else:
        exp_advice = "Gain hands-on experience via internships, apprenticeships, freelance work, or volunteering, and quantify your contributions."

    # 06: Certifications (10%)
    n_cert = len(certifications)
    if n_cert >= 3:
        cert_score = 100.0
    elif n_cert == 2:
        cert_score = 80.0
    elif n_cert == 1:
        cert_score = 62.0
    else:
        cert_score = 20.0

    cert_rec = DOMAIN_CERT_SUGGESTIONS.get(domain, DOMAIN_CERT_SUGGESTIONS["General"])
    if cert_score >= 100.0:
        cert_advice = ""
    elif cert_score >= 75:
        cert_advice = "Strong certification profile. Ensure issuing organization and completion year are listed."
    else:
        cert_advice = f"Earn 1-2 recognized certifications in {domain}, such as: {cert_rec}."

    # 07: Achievements (5%)
    n_ach = len(achievements)
    if n_ach >= 3:
        ach_score = 100.0
    elif n_ach == 2:
        ach_score = 82.0
    elif n_ach == 1:
        ach_score = 64.0
    else:
        ach_score = 22.0

    if ach_score >= 100.0:
        ach_advice = ""
    elif ach_score >= 75:
        ach_advice = "Compelling achievements that differentiate your profile. Keep measurable milestones front and center."
    else:
        ach_advice = "Add an 'Achievements & Awards' section (scholarships, competition ranks, top performer awards, publications, or exceeded targets)."

    # 08: Soft Skills & Communication (10%)
    n_soft = len(soft_skills)
    comm_bonus = min(25.0, (action_hits * 4.5) + (metrics_hits * 4.5))
    soft_base = 20.0 + min(55.0, n_soft * 11.0)
    soft_score = round(min(100.0, soft_base + comm_bonus), 1)

    if soft_score >= 100.0:
        soft_advice = ""
    elif soft_score >= 75:
        soft_advice = "Strong communication signals and soft skills. Continue pairing soft skills (leadership, teamwork) with real workplace examples."
    else:
        soft_advice = "Strengthen communication & soft-skill evidence: highlight leadership, teamwork, and client/stakeholder communication using action verbs and numbers."

    raw_scores = {
        "02": (round(skills_score, 1), skills[:6] if skills else ["No domain skills detected"], skills_advice),
        "03": (round(edu_score, 1), [education] if education else [qual_evidence], edu_advice),
        "04": (round(proj_score, 1), projects[:3] if projects else ["No projects listed"], proj_advice),
        "05": (round(exp_score, 1), ([f"{experience_years} yrs experience"] if experience_years > 0 else []) + internships[:2] or ["No internships or experience listed"], exp_advice),
        "06": (round(cert_score, 1), certifications[:3] if certifications else ["No certifications listed"], cert_advice),
        "07": (round(ach_score, 1), achievements[:3] if achievements else ["No achievements listed"], ach_advice),
        "08": (round(soft_score, 1), soft_skills[:5] if soft_skills else [f"{action_hits} action verbs detected"], soft_advice),
    }

    parameter_scores = []
    overall_score = 0.0
    for code, (name, weight) in PARAMETER_WEIGHTS.items():
        sc, evidence, advice = raw_scores[code]
        weighted_pts = round((sc * weight) / 100.0, 2)
        overall_score += weighted_pts
        parameter_scores.append({
            "code": code,
            "name": name,
            "score": sc,
            "weight": weight,
            "weighted_points": weighted_pts,
            "status": _score_status(sc),
            "evidence": evidence,
            "advice": advice,
        })

    overall_score = round(min(100.0, max(5.0, overall_score)), 1)

    strengths = [
        f"{p['name']} ({p['score']}%)"
        for p in sorted(parameter_scores, key=lambda x: x["score"], reverse=True)
        if p["score"] >= 70
    ][:3]
    if not strengths:
        top_p = max(parameter_scores, key=lambda x: x["score"])
        strengths = [f"Relative strength in {top_p['name']} ({top_p['score']}%)"]

    lowest_params = [
        p for p in sorted(parameter_scores, key=lambda x: x["score"])
        if p["score"] < 100.0 and p["advice"]
    ][:3]
    overall_advice = [f"[{p['code']} {p['name']} - {p['score']}%] {p['advice']}" for p in lowest_params]

    project_suggestions = recommend_projects_for_qualification(
        domain=domain,
        qualification_level=qual_level,
        education=education,
        skills=skills,
        existing_projects=projects,
        missing_skills=missing_skills or [],
        is_student=is_student,
        department=department,
    )

    return {
        "overall_score": overall_score,
        "grade": _grade_from_score(overall_score),
        "domain": domain,
        "qualification_level": qual_level,
        "is_student": is_student,
        "department": department,
        "parameter_scores": parameter_scores,
        "strengths": strengths,
        "overall_advice": overall_advice,
        "project_suggestions": project_suggestions,
    }
