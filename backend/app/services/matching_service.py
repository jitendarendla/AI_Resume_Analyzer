import re
from app.services.parser_service import SKILLS_DATABASE, SKILL_REGEX_MAP, TECH_CASING

SYNONYM_GROUPS = {
    "go": {"go", "golang"},
    "golang": {"go", "golang"},
    "postgresql": {"postgresql", "postgres"},
    "postgres": {"postgresql", "postgres"},
    "aws": {"aws", "amazon web services"},
    "amazon web services": {"aws", "amazon web services"},
    "kubernetes": {"kubernetes", "k8s"},
    "k8s": {"kubernetes", "k8s"},
    "react": {"react", "react.js"},
    "vue": {"vue", "vue.js"},
    "node.js": {"node.js", "node"},
}

def extract_jd_skills(jd_text: str) -> set[str]:
    jd_lower = jd_text.lower()
    found_skills = set()
    for skill, pattern in SKILL_REGEX_MAP.items():
        if pattern.search(jd_lower):
            cased = TECH_CASING.get(skill, skill.title())
            found_skills.add(cased)
    return found_skills

def normalize_skill(sk: str) -> str:
    return TECH_CASING.get(sk.lower(), sk.strip())

def skills_overlap(cand_skills: list[str], jd_skills: set[str]) -> tuple[list[str], list[str]]:
    cand_map = {sk.lower(): sk for sk in cand_skills}
    
    # Add synonyms
    expanded_cand = set(cand_map.keys())
    for sk in list(expanded_cand):
        if sk in SYNONYM_GROUPS:
            expanded_cand.update(SYNONYM_GROUPS[sk])

    matched = []
    missing = []

    for jd_sk in jd_skills:
        jd_lower = jd_sk.lower()
        syns = SYNONYM_GROUPS.get(jd_lower, {jd_lower})
        if any(s in expanded_cand for s in syns):
            matched.append(jd_sk)
        else:
            missing.append(jd_sk)

    return sorted(matched), sorted(missing)

def calculate_ats_score(
    candidate_skills: list[str],
    raw_text: str,
    jd_text: str = "",
    parsed_data: dict = None,
) -> tuple[float, float, list[str], list[str]]:
    """
    Compute dedicated ATS Score (0-100) separately from the 02-08 Overall Profile Score.
    - With JD: skill match % (70%) + JD keyword overlap (30%).
    - Without JD: ATS parseability & completeness (contact 30 + sections 40 + keywords/impact 30).
    """
    if jd_text and jd_text.strip():
        jd_skills = extract_jd_skills(jd_text)
        matched_skills, missing_skills = skills_overlap(candidate_skills, jd_skills)
        skill_match_pct = (len(matched_skills) / len(jd_skills)) * 100.0 if jd_skills else 75.0

        jd_words = set(re.findall(r'\w+', jd_text.lower()))
        cand_words = set(re.findall(r'\w+', (raw_text or "").lower()))
        word_overlap = (len(jd_words.intersection(cand_words)) / max(len(jd_words), 1)) * 100.0 if jd_words else 50.0

        ats_score = round(min(100.0, max(10.0, (skill_match_pct * 0.7) + (word_overlap * 0.3))), 1)
        return ats_score, round(min(100.0, skill_match_pct), 1), matched_skills, missing_skills

    # No JD provided: compute standalone ATS Resume Parseability & Completeness Score
    data = parsed_data or {}
    text_lower = (raw_text or "").lower()

    contact_pts = 0.0
    if data.get("email") or re.search(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}', raw_text or ""):
        contact_pts += 10.0
    if data.get("phone") or re.search(r'\d{7,}', re.sub(r'\D', '', raw_text or "")):
        contact_pts += 10.0
    if data.get("location"):
        contact_pts += 5.0
    if data.get("linkedin") or data.get("github") or "linkedin.com" in text_lower or "github.com" in text_lower:
        contact_pts += 5.0

    section_pts = 0.0
    if candidate_skills:
        section_pts += 10.0
    if data.get("education") or any(k in text_lower for k in ("education", "b.tech", "bachelor", "master", "degree", "university")):
        section_pts += 10.0
    if float(data.get("experience_years") or 0.0) > 0 or (data.get("internships") or []):
        section_pts += 10.0
    if (data.get("projects") or []) or (data.get("certifications") or []):
        section_pts += 10.0

    skill_density_pts = min(15.0, len(candidate_skills) * 2.0)
    action_hits = sum(
        1 for v in ("led", "managed", "built", "designed", "developed", "analyzed", "improved", "delivered", "implemented")
        if re.search(r'\b' + v + r'\b', text_lower)
    )
    metrics_hits = len(re.findall(r'\b\d+(?:\.\d+)?%|\$\d+|₹\d+|\b\d+\+\b', raw_text or ""))
    impact_pts = min(15.0, (action_hits * 2.0) + (metrics_hits * 2.5))

    ats_score = round(min(100.0, max(15.0, contact_pts + section_pts + skill_density_pts + impact_pts)), 1)
    skill_match_pct = round(min(100.0, 40.0 + len(candidate_skills) * 6.0), 1)
    return ats_score, skill_match_pct, candidate_skills[:6], []

def match_candidate_to_jd(
    candidate_skills: list[str],
    raw_text: str,
    jd_text: str,
    parsed_data: dict = None
) -> dict:
    from app.services.evaluation_service import evaluate_candidate_profile

    ats_score, skill_match_pct, matched_skills, missing_skills = calculate_ats_score(
        candidate_skills,
        raw_text,
        jd_text,
        parsed_data=parsed_data,
    )

    result = {
        "ats_score": ats_score,
        "skill_match_pct": skill_match_pct,
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
    }

    if parsed_data is not None:
        evaluation = evaluate_candidate_profile(
            parsed_data,
            raw_text,
            jd_text=jd_text,
            jd_match_pct=skill_match_pct if (jd_text and jd_text.strip()) else None,
            missing_skills=missing_skills,
        )
        result["evaluation"] = evaluation
        if not (jd_text and jd_text.strip()):
            result["missing_skills"] = [
                f"{p['name']} (Improve)"
                for p in sorted(evaluation["parameter_scores"], key=lambda x: x["score"])[:3]
                if p["score"] < 70
            ]

    return result
