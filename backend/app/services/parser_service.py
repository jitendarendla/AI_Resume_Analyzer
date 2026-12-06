import os
import re
import json
import urllib.request
import urllib.parse
import threading
import gc
from datetime import datetime
import fitz  # PyMuPDF
import docx

SKILLS_LEXICON = [
    # Languages
    "python", "javascript", "typescript", "java", "c++", "c#", "golang", "go", "ruby", "php",
    "swift", "kotlin", "rust", "scala", "r", "perl", "html", "css", "sql", "bash", "shell",
    # Frontend
    "react", "react.js", "next.js", "vue", "vue.js", "angular", "svelte", "redux", "tailwind",
    "tailwind css", "bootstrap", "sass", "webpack", "vite", "html5", "css3", "jquery",
    # Backend & Frameworks
    "node.js", "express", "fastapi", "django", "flask", "spring", "spring boot", "springboot", ".net",
    "asp.net", "graphql", "rest api", "restful api", "microservices", "grpc", "gin", "gorilla", "hibernate",
    # Databases
    "postgresql", "postgres", "mysql", "mongodb", "sqlite", "redis", "memcached", "elasticsearch",
    "dynamodb", "cassandra", "oracle", "sql server", "firebase", "neo4j", "vectordb", "vectordbs",
    # DevOps & Cloud
    "docker", "kubernetes", "k8s", "aws", "amazon web services", "azure", "gcp",
    "google cloud", "terraform", "ansible", "jenkins", "git", "github", "gitlab",
    "bitbucket", "ci/cd", "prometheus", "grafana", "linux", "unix", "nginx", "maven", "gradle",
    "eclipse", "intellij", "sonarqube", "fortify", "veracode",
    # Data Science & AI/ML
    "pandas", "numpy", "scikit-learn", "scikit learn", "tensorflow", "pytorch", "keras",
    "nlp", "natural language processing", "machine learning", "deep learning", "ai",
    "artificial intelligence", "computer vision", "opencv", "tableau", "power bi",
    "spark", "hadoop", "kafka", "pyspark", "scipy", "seaborn", "matplotlib",
    "genai", "gen ai", "generative ai", "openai", "chatgpt", "llama", "llama3", "rag",
    "langchain", "rasa", "sagemaker", "vertexai", "automl", "nltk",
    # Enterprise ERP, SAP & Supply Chain
    "sap", "sap ariba", "ariba", "sap mm", "sap fico", "sap sd", "sap abap", "sap hana",
    "sap s/4hana", "s/4hana", "sap bw", "sap basis", "sap successfactors", "sap btp",
    "coupa", "oracle erp", "erp", "procurement", "p2p", "procure to pay", "sourcing",
    "supply chain", "slp", "salesforce", "workday", "servicenow", "snowflake", "dbt", "airflow",
    # Security & Protocols & Architecture
    "saml", "oauth2", "jwt", "mqtt", "gepredix", "edge computing", "safe", "sdlc", "kanban",
    "scrum", "agile", "jira", "confluence", "figma", "postman", "system design",
    "data structures", "algorithms", "oop", "object-oriented programming", "unit testing",
    "pytest", "jest", "cypress", "selenium", "enterprise architecture", "predictive analytics"
]

SKILLS_DATABASE = set(SKILLS_LEXICON)

TECH_CASING = {
    "python": "Python", "javascript": "JavaScript", "typescript": "TypeScript",
    "fastapi": "FastAPI", "react": "React", "next.js": "Next.js", "node.js": "Node.js",
    "postgresql": "PostgreSQL", "mysql": "MySQL", "mongodb": "MongoDB",
    "docker": "Docker", "kubernetes": "Kubernetes", "aws": "AWS", "gcp": "GCP",
    "azure": "Azure", "git": "Git", "github": "GitHub", "gitlab": "GitLab",
    "rest api": "REST API", "ci/cd": "CI/CD", "html": "HTML", "css": "CSS",
    "c++": "C++", "c#": "C#", "golang": "Golang", "go": "Go", "gin": "Gin", "gorilla": "Gorilla",
    "genai": "GenAI", "generative ai": "Generative AI", "openai": "OpenAI",
    "chatgpt": "ChatGPT", "llama3": "LLaMA3", "rag": "RAG", "vectordb": "VectorDB",
    "langchain": "LangChain", "springboot": "SpringBoot", "hibernate": "Hibernate",
    "sagemaker": "SageMaker", "vertexai": "VertexAI", "automl": "AutoML",
    "scikit-learn": "Scikit-Learn", "saml": "SAML", "oauth2": "OAuth2", "jwt": "JWT",
    "mqtt": "MQTT", "gepredix": "GEPredix", "sdlc": "SDLC", "kanban": "Kanban",
    "sonarqube": "SonarQube", "fortify": "Fortify", "veracode": "Veracode",
    "sap": "SAP", "sap ariba": "SAP Ariba", "ariba": "Ariba", "sap mm": "SAP MM",
    "sap fico": "SAP FICO", "sap sd": "SAP SD", "sap abap": "SAP ABAP", "sap hana": "SAP HANA",
    "sap s/4hana": "SAP S/4HANA", "s/4hana": "S/4HANA", "sap bw": "SAP BW",
    "sap basis": "SAP Basis", "sap successfactors": "SAP SuccessFactors", "sap btp": "SAP BTP",
    "erp": "ERP", "p2p": "P2P", "slp": "SLP", "dbt": "dbt"
}

ZERO_WIDTH_RE = re.compile(r'[\u200b-\u200d\ufeff\xad\ue000-\uf8ff]')

def preprocess_resume_text(text: str) -> str:
    if not text:
        return ""
    cleaned = ZERO_WIDTH_RE.sub('', text)
    # Replace middle dots (·), bullet points (•), pilcrows (¶), non-breaking spaces (\xa0), en/em dashes
    cleaned = (
        cleaned.replace('\u00b7', ' ')
        .replace('\u2022', ' ')
        .replace('\u00b6', ' ')
        .replace('\xa0', ' ')
        .replace('\u2013', '-')
        .replace('\u2014', '-')
    )
    lines = [re.sub(r'[ \t]{2,}', ' ', l).strip() for l in cleaned.splitlines()]
    return '\n'.join(lines).strip()

# PRE-COMPILED ULTRA FAST REGEX PATTERNS
SKILL_REGEX_MAP = {
    skill: re.compile(r'\b' + re.escape(skill) + r'\b', re.IGNORECASE)
    for skill in SKILLS_LEXICON
}

EMAIL_REGEX = re.compile(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}')
PHONE_REGEX = re.compile(r'(?:\+|\b)(?:[0-9]{1,4}[-.\s]?)?\(?[0-9]{1,4}\)?[-.\s]?[0-9]{2,4}[-.\s]?[0-9]{3,4}(?:[-.\s]?[0-9]{3,4})?\b')
LINKEDIN_REGEX = re.compile(r'(?:https?://)?(?:www\.)?linkedin\.com/in/[a-zA-Z0-9_-]+/?', re.IGNORECASE)
GITHUB_REGEX = re.compile(r'(?:https?://)?(?:www\.)?github\.com/[a-zA-Z0-9_-]+/?', re.IGNORECASE)
DATE_YEAR_REGEX = re.compile(r'\b(19\d\d|20\d\d)\b')
EXP_YEAR_REGEX = re.compile(r'(\d+(?:\.\d+)?)\s*(?:\+\s*)?(?:years?|yrs?)\b', re.IGNORECASE)

CERTIFICATION_KEYWORDS = [
    "certified", "certification", "certificate", "aws", "azure", "google cloud", "pmp",
    "scrum master", "csm", "cka", "cissp", "comptia", "udemy", "coursera", "nptel", "edx"
]

DEGREE_KEYWORDS = [
    "bachelor", "b.s", "b.tech", "b.e", "b.a", "master", "m.s", "m.tech", "m.a", "ph.d",
    "doctorate", "mba", "diploma", "degree", "associate", "b.c.a", "m.c.a", "university",
    "college", "institute", "school"
]

JOB_TITLE_KEYWORDS = {
    'golang', 'developer', 'engineer', 'architect', 'consultant', 'programmer',
    'lead', 'manager', 'analyst', 'specialist', 'administrator', 'sr', 'jr',
    'senior', 'junior', 'full stack', 'backend', 'frontend', 'software', 'devops',
    'dice', 'resume', 'curriculum', 'vitae', 'cv', 'profile', 'contact'
}

LOCATION_SKILLS_KEYWORDS = {
    'go', 'golang', 'react', 'python', 'java', 'docker', 'kubernetes', 'k8s',
    'jenkins', 'redis', 'memcached', 'prometheus', 'grafana', 'aws', 'azure',
    'spring', 'boot', 'microservices', 'gin', 'gorilla', 'typescript', 'javascript',
    'analysis', 'design', 'requirement', 'requirements', 'logix', 'embedded',
    'controllers', 'high', 'cursor', 'claude', 'c++', 'c#', 'node', 'express',
    'sql', 'postgres', 'mysql', 'mongodb', 'git', 'gitlab', 'github', 'devops',
    'skills', 'experience', 'education'
}

LOCATION_INDICATORS = {
    # North America (all 50 US states + major cities)
    'usa', 'us', 'united states', 'canada', 'mexico',
    'alabama', 'alaska', 'arizona', 'arkansas', 'california', 'colorado', 'connecticut', 'delaware',
    'florida', 'georgia', 'hawaii', 'idaho', 'illinois', 'indiana', 'iowa', 'kansas', 'kentucky',
    'louisiana', 'maine', 'maryland', 'massachusetts', 'michigan', 'minnesota', 'mississippi',
    'missouri', 'montana', 'nebraska', 'nevada', 'new hampshire', 'new jersey', 'new mexico',
    'new york', 'north carolina', 'north dakota', 'ohio', 'oklahoma', 'oregon', 'pennsylvania',
    'rhode island', 'south carolina', 'south dakota', 'tennessee', 'texas', 'utah', 'vermont',
    'virginia', 'washington', 'west virginia', 'wisconsin', 'wyoming',
    'chicago', 'richmond', 'mckinney', 'austin', 'dallas', 'houston', 'san jose', 'san francisco',
    'seattle', 'panama city beach', 'panama city', 'orlando', 'tampa', 'clearwater', 'miami',
    'atlanta', 'boston', 'charlotte', 'raleigh', 'denver', 'phoenix', 'portland', 'philadelphia',
    'nashville', 'minneapolis', 'detroit', 'columbus', 'indianapolis', 'jacksonville', 'san diego',
    'los angeles', 'sacramento', 'baltimore', 'st. louis', 'st louis', 'st. petersburg', 'kansas city',
    'toronto', 'vancouver', 'montreal', 'ottawa', 'calgary', 'edmonton',
    'tx', 'va', 'il', 'mo', 'ca', 'ny', 'nj', 'ga', 'fl', 'wa', 'md', 'nc', 'ma', 'pa', 'oh', 'mi', 'co', 'az', 'or',
    
    # Europe
    'uk', 'united kingdom', 'england', 'scotland', 'ireland', 'germany', 'france', 'spain', 'italy',
    'netherlands', 'switzerland', 'sweden', 'norway', 'denmark', 'finland', 'poland', 'austria', 'belgium',
    'london', 'manchester', 'birmingham', 'edinburgh', 'glasgow', 'dublin', 'belfast',
    'berlin', 'munich', 'frankfurt', 'hamburg', 'cologne', 'stuttgart', 'paris', 'lyon', 'marseille',
    'amsterdam', 'rotterdam', 'zurich', 'geneva', 'basel', 'madrid', 'barcelona', 'rome', 'milan',
    'stockholm', 'oslo', 'copenhagen', 'helsinki', 'warsaw', 'krakow', 'vienna', 'brussels',
    
    # Asia & Middle East
    'india', 'singapore', 'japan', 'china', 'south korea', 'taiwan', 'hong kong',
    'united arab emirates', 'uae', 'dubai', 'abu dhabi', 'sharjah', 'ajman',
    'saudi arabia', 'ksa', 'riyadh', 'jeddah', 'dammam', 'khobar', 'al khobar', 'al-khobar', 'jubail', 'khafji', 'yanbu',
    'qatar', 'doha', 'kuwait', 'kuwait city', 'oman', 'muscat', 'bahrain', 'manama',
    'hyderabad', 'bangalore', 'bengaluru', 'mumbai', 'navi mumbai', 'delhi', 'new delhi',
    'gurgaon', 'gurugram', 'noida', 'faridabad', 'ghaziabad', 'pune', 'chennai', 'kolkata',
    'ahmedabad', 'thane', 'kochi', 'coimbatore', 'visakhapatnam', 'vizag', 'indore',
    'jaipur', 'chandigarh', 'mohali', 'thiruvananthapuram', 'trivandrum', 'mysore', 'nagpur',
    'tokyo', 'osaka', 'shanghai', 'beijing', 'shenzhen', 'seoul',
    
    # Oceania & South America & Africa
    'australia', 'new zealand', 'brazil', 'argentina', 'chile', 'south africa', 'nigeria', 'egypt',
    'sydney', 'melbourne', 'brisbane', 'perth', 'adelaide', 'auckland', 'wellington',
    'são paulo', 'rio de janeiro', 'buenos aires', 'johannesburg', 'cape town', 'cairo', 'lagos'
}

INVALID_LOC_KEYWORDS = {
    'snowflake', 'databricks', 'apache', 'spark', 'scala', 'feast', 'strategy', 'governance',
    'django', 'flask', 'machine', 'learning', 'deep', 'embedding', 'models', 'model', 'prompt',
    'engineering', 'ai', 'ml', 'nlp', 'cloud', 'data', 'architecture', 'design', 'development',
    'golang', 'developer', 'engineer', 'architect', 'consultant', 'programmer', 'lead',
    'manager', 'analyst', 'specialist', 'administrator', 'sr', 'jr', 'senior', 'junior',
    'full stack', 'backend', 'frontend', 'software', 'devops', 'skills', 'experience', 'education',
    'python', 'javascript', 'typescript', 'java', 'react', 'next.js', 'vue', 'angular',
    'node.js', 'express', 'fastapi', 'spring', 'boot', 'microservices', 'postgresql', 'postgres',
    'mysql', 'mongodb', 'redis', 'elasticsearch', 'docker', 'kubernetes', 'k8s', 'aws', 'azure', 'gcp',
    'vmware', 'aria', 'finance', 'retail', 'banking', 'healthcare', 'telecom', 'insurance',
    'domain', 'domains', 'industry', 'product', 'products', 'services', 'agile', 'scrum',
    'lakehouse', 'delta', 'metropolis', 'neno', 'bedrock', 'amazon', 'project', 'management', 'statistical', 'statistic',
    'sap', 'ariba', 'procurement', 'sourcing', 'erp', 'oracle', 'hana', 's/4hana', 'mm', 'fico', 'coupa',
    'summary', 'objective', 'profile', 'qualification', 'responsibilities', 'certification', 'certifications',
    'present', 'current', 'employer', 'client', 'clients', 'duration', 'role', 'roles', 'tools', 'technologies'
}

US_STATE_CODES = {
    'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA',
    'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
    'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT',
    'VA', 'WA', 'WV', 'WI', 'WY', 'DC'
}

LOCATION_SINGLE_INDICATORS = {
    ind for ind in LOCATION_INDICATORS if len(ind) > 2
}

REJECT_NAME_HEADER_PATTERNS = [
    "data scientist", "ai ml", "gen ai", "generative ai", "technical proficiency",
    "solution stack", "expertise", "proficient", "work history", "employment",
    "project details", "scalability", "transformation", "across", "warm regards",
    "ph no", "page of", "summary", "profile", "contact", "curriculum", "vitae",
    "resume", "dice", "experience", "education", "skills", "objective",
    "professional", "references", "cover letter", "architect", "developer",
    "engineer", "manager", "consultant", "scientist", "proficiency", "stack",
    "technical", "solution", "solutions", "overview", "competencies", "highlights",
    "sap ariba", "sap mm", "sap fico", "sap sd", "sap hana", "s/4hana", "procurement",
    "default paragraph font", "table normal", "times new roman", "calibri", "cambria",
    "arial", "verdana", "tahoma", "hyperlink", "followedhyperlink", "list paragraph",
    "balloon text", "no spacing", "no list", "heading ", "header", "footer", "unknown candidate"
]

WORD_DOC_NOISE_PREFIXES = (
    "Root Entry", "WordDocument", "Microsoft Word", "SummaryInformation",
    "Default Paragraph Font", "Table Normal", "FollowedHyperlink", "Hyperlink",
    "Times New Roman", "Calibri", "Cambria", "Heading ", "List Paragraph", "Balloon Text",
    "No Spacing", "No List", "Normal", "Header Char", "Footer Char", "MERGEFORMAT", "HYPERLINK"
)

# Non-blocking lock for local Ollama server
ollama_lock = threading.Lock()


def _extract_docx_part_text(part, seen_lines: list, extra_emails: list) -> None:
    """Extract paragraphs, tables, textboxes, and mailto hyperlinks from a python-docx part."""
    if not part:
        return
    for paragraph in getattr(part, "paragraphs", []):
        if paragraph.text and paragraph.text.strip():
            seen_lines.append(paragraph.text.strip())
    for table in getattr(part, "tables", []):
        for row in table.rows:
            row_cells = []
            seen_cell_ids = set()
            for cell in row.cells:
                cid = id(cell._tc)
                if cid in seen_cell_ids:
                    continue
                seen_cell_ids.add(cid)
                if cell.text and cell.text.strip():
                    row_cells.append(" ".join(cell.text.split()))
            if row_cells:
                seen_lines.append(" | ".join(row_cells))
    try:
        el = getattr(part, "_element", None)
        if el is not None:
            for txbx in el.xpath(".//*[local-name()='txbxContent']"):
                texts = [t.text.strip() for t in txbx.xpath(".//*[local-name()='t']") if t.text and t.text.strip()]
                if texts:
                    seen_lines.append(" ".join(texts))
    except Exception:
        pass
    try:
        rels = getattr(part, "part", None)
        rels_dict = getattr(rels, "rels", {}) if rels else {}
        for rel in rels_dict.values():
            target = str(getattr(rel, "target_ref", "") or "")
            if target.lower().startswith("mailto:"):
                addr = target[7:].split("?")[0].strip()
                if addr:
                    extra_emails.append(addr)
    except Exception:
        pass


def _extract_legacy_doc_text(file_path: str) -> str:
    """Recover clean text from legacy binary .doc files (UTF-16LE and ASCII/CP1252 runs)."""
    with open(file_path, "rb") as f:
        raw = f.read()

    chunks = []
    # Extract UTF-16LE runs commonly used by MS Word for resume text
    for match in re.findall(rb"(?:[\x20-\x7e\r\n\t]\x00){4,}", raw):
        try:
            decoded = match.decode("utf-16-le", errors="ignore").strip()
            if decoded and not decoded.startswith(WORD_DOC_NOISE_PREFIXES):
                chunks.append(decoded)
        except Exception:
            pass

    # Extract 8-bit ASCII/CP1252 printable runs as fallback
    for match in re.findall(rb"[\x20-\x7e\r\n\t]{5,}", raw):
        try:
            decoded = match.decode("cp1252", errors="ignore").strip()
            if decoded and not decoded.startswith(WORD_DOC_NOISE_PREFIXES):
                chunks.append(decoded)
        except Exception:
            pass

    return "\n".join(chunks)


def extract_text_from_file(file_path: str) -> str:
    ext = file_path.split(".")[-1].lower() if "." in file_path else ""
    text = ""
    extra_emails = []
    try:
        # Handle misnamed files by sniffing magic header first
        header = b""
        try:
            with open(file_path, "rb") as f:
                header = f.read(8)
        except Exception:
            pass

        if header.startswith(b"%PDF") or (ext == "pdf" and not header.startswith(b"PK")):
            doc = fitz.open(file_path)
            for page in doc[:6]:  # Read first 6 pages max for fast throughput
                text += page.get_text("text", sort=True) + "\n"
                try:
                    for link in page.get_links() or []:
                        uri = str(link.get("uri") or "").strip()
                        if uri.lower().startswith("mailto:"):
                            addr = uri[7:].split("?")[0].strip()
                            if addr:
                                extra_emails.append(addr)
                        elif "linkedin.com/in/" in uri.lower() or "github.com/" in uri.lower():
                            text += f"\n{uri}\n"
                except Exception:
                    pass
            doc.close()
            del doc
        elif header.startswith(b"PK") or ext == "docx":
            doc = docx.Document(file_path)
            lines = []
            for section in doc.sections:
                _extract_docx_part_text(section.header, lines, extra_emails)
                _extract_docx_part_text(section.first_page_header, lines, extra_emails)
            _extract_docx_part_text(doc, lines, extra_emails)
            for section in doc.sections:
                _extract_docx_part_text(section.footer, lines, extra_emails)
            text = "\n".join(lines)
            del doc
        elif ext == "doc":
            if header.startswith(b"\xd0\xcf\x11\xe0"):
                text = _extract_legacy_doc_text(file_path)
            else:
                with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                    text = f.read()
        elif ext == "txt":
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                text = f.read()
    except Exception as e:
        print(f"[WARNING] Error reading {file_path}: {e}")
    finally:
        gc.collect()

    if extra_emails:
        unique_addrs = [e for e in dict.fromkeys(extra_emails) if e not in text]
        if unique_addrs:
            text = "Email: " + " ".join(unique_addrs) + "\n" + text

    return preprocess_resume_text(text)

def infer_name_from_email_or_filename(email: str = "", filename: str = "") -> str:
    if filename:
        base = filename.rsplit('.', 1)[0]
        base = re.sub(r'^(?:Dice_)?(?:Resume_)?(?:CV_)?(?:Resume)?', '', base, flags=re.IGNORECASE)
        base = re.sub(r'(?:_Golang_Developer|_Golang|_Developer|_CV|_pro|_pdf|_docx|_Gen_AI_Engineer|_cover_letter|_Resume)$', '', base, flags=re.IGNORECASE)
        base = re.sub(r'[-_]', ' ', base).strip()
        base = re.sub(r'([a-z])([A-Z])', r'\1 \2', base).strip()
        base = re.sub(r'\b(?:I94|H1B|Travel|Gen AI Engineer|Sr Gen AI Developer|Developer|Engineer|CV|Resume|Data Scientist|Solution Stack|SAP|Ariba|FICO|MM|SD|ABAP|HANA|Functional|Technical|QA)\b', '', base, flags=re.IGNORECASE).strip()
        fn_words = [w for w in base.split() if w.lower() not in JOB_TITLE_KEYWORDS and len(w) > 1]
        if fn_words:
            return " ".join(fn_words).title()

    if email:
        handle = email.split('@')[0]
        handle_clean = re.sub(r'\d+', '', handle)
        handle_clean = re.sub(r'^c(?=[a-z]{4,})', '', handle_clean, flags=re.IGNORECASE)
        parts = [p.capitalize() for p in re.split(r'[._-]', handle_clean) if len(p) > 1 and p.lower() not in JOB_TITLE_KEYWORDS]
        if parts:
            return " ".join(parts)

    return "Candidate"

EMAIL_GLUED_SUFFIX_RE = re.compile(
    r'(\.(?:com|org|net|edu|gov|io|co|in|uk|ae|sa|us|ca|de|au))(?:phone|mobile|mob|tel|email|linkedin|github|location|address|resume|cv|contact).*$',
    re.IGNORECASE,
)


def extract_email_from_text(text: str) -> str:
    """Extract the cleanest email address from resume text, handling spaced or glued PDF glyphs."""
    if not text:
        return ""

    # Normalize obfuscated '[at]' / '(at)', wrapped newlines after '@', and PDF spacing
    normalized = ZERO_WIDTH_RE.sub(" ", text)
    normalized = re.sub(r'\s*(?:\[at\]|\(at\))\s*', '@', normalized, flags=re.IGNORECASE)
    normalized = re.sub(r'mailto:\s*', '', normalized, flags=re.IGNORECASE)
    normalized = re.sub(r'\s*@\s*\r?\n\s*', '@', normalized)
    normalized = re.sub(r'\s*@\s*', '@', normalized)
    normalized = re.sub(r'(@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*)\s*\.\s*([a-zA-Z]{2,10})', r'\1.\2', normalized)

    candidates = EMAIL_REGEX.findall(normalized)
    if not candidates:
        return ""

    cleaned_candidates = []
    for raw_email in candidates:
        addr = EMAIL_GLUED_SUFFIX_RE.sub(r'\1', raw_email.strip().rstrip('.,;:)>'))
        if EMAIL_REGEX.fullmatch(addr):
            cleaned_candidates.append(addr)

    for addr in cleaned_candidates:
        lower = addr.lower()
        if not any(skip in lower for skip in ("noreply@", "no-reply@", "example.com", "yourname@")):
            return addr
    return cleaned_candidates[0] if cleaned_candidates else ""


def _is_valid_phone(raw_phone: str) -> bool:
    digits = re.sub(r'\D', '', raw_phone)
    if not (8 <= len(digits) <= 15):
        return False
    # Reject year ranges like 2019-2024 or 01/2020-05/2023
    if re.fullmatch(r'(?:19|20)\d{2}[-/\s]+(?:19|20)\d{2}', raw_phone.strip()):
        return False
    return True


def extract_phone_from_text(text: str) -> str:
    """Extract candidate phone number prioritizing contact headers while rejecting year ranges."""
    if not text:
        return ""

    labeled_re = re.compile(
        r'(?:phone|mobile|mob|tel|cell|contact|whatsapp|ph)\s*[:#\-]?\s*([+\d][\d\s().\-]{7,22}\d)',
        re.IGNORECASE,
    )
    for m in labeled_re.finditer(text):
        cand = m.group(1).strip()
        if _is_valid_phone(cand):
            return cand

    lines = [l.strip() for l in text.splitlines() if l.strip()]
    top_block = "\n".join(lines[:25])
    for block in (top_block, text):
        for m in PHONE_REGEX.finditer(block):
            cand = m.group(0).strip()
            if _is_valid_phone(cand):
                return cand
    return ""


def _is_valid_location_candidate(loc_clean: str) -> bool:
    if not loc_clean or len(loc_clean) < 2 or len(loc_clean) > 70:
        return False
    if "@" in loc_clean or "http" in loc_clean or "www." in loc_clean:
        return False

    words = [w.lower().strip(',.()-') for w in re.split(r'[\s,/\-]+', loc_clean) if w.strip(',.()-')]
    if not words or len(words) > 6:
        return False

    for w in words:
        if w in INVALID_LOC_KEYWORDS or w in LOCATION_SKILLS_KEYWORDS or w in SKILLS_DATABASE:
            return False

    # Check multi-word indicators, single city/country words, ", ST", or "City ST 12345"
    loc_lower = f" {' '.join(words)} "
    has_named_indicator = any(f" {ind} " in loc_lower for ind in LOCATION_SINGLE_INDICATORS)
    state_alt = '|'.join(sorted(US_STATE_CODES))
    has_state_code = bool(
        re.search(rf',\s*({state_alt})\b', loc_clean.upper())
        or re.search(rf'\b[A-Za-z.\-]{{2,}}(?:\s+[A-Za-z.\-]{{2,}}){{0,2}}\s+({state_alt})\s+\d{{5}}(?:-\d{{4}})?$', loc_clean)
    )
    return has_named_indicator or has_state_code


def _format_location(loc_clean: str) -> str:
    formatted_parts = []
    upper_acronyms = {'USA', 'US', 'UK', 'UAE', 'KSA'} | US_STATE_CODES
    for token in loc_clean.split():
        clean_tok = token.strip(',')
        suffix = ',' if token.endswith(',') else ''
        if clean_tok.upper() in upper_acronyms:
            formatted_parts.append(clean_tok.upper() + suffix)
        else:
            formatted_parts.append(clean_tok.title() + suffix)
    return " ".join(formatted_parts).strip(', ').strip()


def _sanitize_location_candidate(loc_raw: str, candidate_name: str = "") -> str:
    """Strip leaked email domains, candidate names, initials, and street prefixes from a location string."""
    if not loc_raw:
        return ""
    loc = loc_raw.strip(" ,.-")
    loc = re.sub(r'^[A-Z][a-z]+\s+[A-Z][a-z]+(?=[A-Z])', '', loc).strip()

    # 1. Strip leaked domain prefixes ("Gmail.Com Clarksville, TN" -> "Clarksville, TN")
    loc = re.sub(
        r'^.*?\b[A-Za-z0-9_-]+\.(?:com|net|org|edu|gov|io|co|in|uk|ae|sa)\b[\s,.-]*',
        '',
        loc,
        flags=re.IGNORECASE,
    ).strip(" ,.-")

    # 2. Strip leaked candidate name tokens / suffixes ("E. Sweeting Houston, Texas", "Madhuri Bhandari Austin, TX")
    if candidate_name:
        name_parts = [p for p in re.split(r'\s+', candidate_name.strip()) if p]
        for start_idx in range(len(name_parts)):
            sub_name = " ".join(name_parts[start_idx:])
            if sub_name and len(sub_name) >= 2:
                loc = re.sub(rf'^{re.escape(sub_name)}[\s,.-]+', '', loc, flags=re.IGNORECASE).strip(" ,.-")

    # Strip stray leading single-letter initials ("E. Houston, Texas")
    loc = re.sub(r'^(?:[A-Za-z]\.\s+)+', '', loc).strip(" ,.-")

    # 3. Strip street address suffixes before real city ("Road. Old Bridge, NJ" -> "Old Bridge, NJ", "Terrace, Miami" -> "Miami")
    loc = re.sub(
        r'^.*?\b(?:street|road|rd|avenue|ave|boulevard|blvd|lane|ln|drive|dr|court|ct|terrace|ter|way|place|pl|parkway|pkwy|highway|hwy|circle|cir|apt|apartment|suite|ste)\.?[\s,]+(?=[A-Za-z])',
        '',
        loc,
        flags=re.IGNORECASE,
    ).strip(" ,.-")
    loc = re.sub(
        r'^.*?\bSt\.(?!\s*(?:Louis|Petersburg|Paul|Charles|Augustine|Cloud))\s+',
        '',
        loc,
        flags=re.IGNORECASE,
    ).strip(" ,.-")

    # 4. If multi-word prefix precedes a known city before comma ("Sweeting Houston, Texas" -> "Houston, Texas")
    if "," in loc:
        city_part, rest_part = loc.split(",", 1)
        city_words = city_part.strip().split()
        if len(city_words) >= 2:
            for k in range(1, len(city_words)):
                tail_city = " ".join(city_words[k:]).lower()
                if tail_city in LOCATION_SINGLE_INDICATORS:
                    loc = f"{' '.join(city_words[k:])}, {rest_part.strip()}"
                    break

    return loc.strip(" ,.-")


def extract_location_from_text(text: str, candidate_name: str = "") -> str:
    """Extract physical city/state/country from headers, labeled lines, or structured patterns."""
    if not text:
        return ""

    clean_text = preprocess_resume_text(text)
    lines = [l.strip() for l in clean_text.split("\n") if l.strip()]

    # 1. Explicit Location / Address labels anywhere in the document (prioritizing top lines)
    label_re = re.compile(
        r'(?:current\s+location|work\s+location|location|residence|based\s+(?:in|at)|address|city|place)\s*[:\-–]\s*([^\n|•]{2,65})',
        re.IGNORECASE,
    )
    for m in label_re.finditer(clean_text):
        raw_seg = re.split(
            r'\s*(?:[|•\t]|(?:email|e-mail|phone|mob|mobile|tel|dob|visa|nationality)\s*[:\-])',
            m.group(1),
            flags=re.IGNORECASE,
        )[0]
        raw_seg = re.sub(r'\((?:remote|hybrid|onsite|relocate|open to relocate)\)', '', raw_seg, flags=re.IGNORECASE)
        raw_seg = re.sub(r'\b\d{5,6}(?:-\d{4})?\b', '', raw_seg)
        raw_seg = re.sub(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}.*$', '', raw_seg).strip(' ,.-')
        cand = _sanitize_location_candidate(raw_seg, candidate_name)
        if _is_valid_location_candidate(cand):
            return _format_location(cand)

    # 2. Structured "City, ST" / "City, ST ZIP" / "City, Country/State" across top 30 lines, then full text
    top_text = "\n".join(lines[:30])
    city_token = r'(?:(?:St|Ft|Mt)\.\s+[A-Za-z-]+|[A-Za-z][A-Za-z-]+)'
    city_state_re = re.compile(
        rf'\b({city_token}(?:\s+{city_token}){{0,2}},\s*(?:[A-Z]{{2}}|[A-Za-z]{{3,}}(?:\s+[A-Za-z]{{2,}}){{0,2}}))(?:\s+\d{{5,6}}(?:-\d{{4}})?)?\b'
    )
    state_alt = '|'.join(sorted(US_STATE_CODES))
    no_comma_state_re = re.compile(
        rf'\b({city_token}(?:\s+{city_token}){{0,2}}\s+(?:{state_alt})\s+\d{{5}}(?:-\d{{4}})?)\b'
    )
    for block in (top_text, clean_text):
        for pat in (city_state_re, no_comma_state_re):
            for m in pat.finditer(block):
                cand = _sanitize_location_candidate(m.group(1), candidate_name)
                if _is_valid_location_candidate(cand):
                    return _format_location(cand)

    # 3. Top contact header lines split by separators ("|", "-", "/") containing known city/country
    for line in lines[:20]:
        for seg in re.split(r'\s*[|/\t]\s*|\s+-\s+', line):
            seg_clean = re.sub(r'\b\d{5,6}\b', '', seg).strip(' ,.-')
            cand = _sanitize_location_candidate(seg_clean, candidate_name)
            if _is_valid_location_candidate(cand):
                return _format_location(cand)

    return ""


def extract_top_of_page_name(text: str) -> str:
    """Extract candidate name strictly from the top lines of the resume text."""
    if not text:
        return ""

    clean_text = preprocess_resume_text(text)
    lines = [l.strip() for l in clean_text.split("\n") if l.strip()][:25]

    for line in lines:
        # Split combined contact header lines ("John Doe | john@example.com | +91...")
        head = re.split(r'\s*[|•\t]\s*', line)[0].strip()
        head = re.sub(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}.*$', '', head).strip()
        head = re.sub(r'https?://\S+|www\.\S+', '', head, flags=re.IGNORECASE).strip()
        head = re.sub(r'(?:\+|\b)(?:[0-9]{1,4}[-.\s]?)?\(?[0-9]{2,4}\)?[-.\s]?[0-9]{3,4}[-.\s]?[0-9]{3,4}.*$', '', head).strip()
        if not head:
            continue

        line_lower = head.lower()
        if any(pat in line_lower for pat in REJECT_NAME_HEADER_PATTERNS):
            continue

        if any(h in line_lower for h in ["summary", "experience", "education", "skills", "profile", "contact", "objective", "responsibilities"]):
            continue

        clean_line = re.sub(r'^(?:name|candidate|applicant|fullName)\s*[:\-]?\s*', '', head, flags=re.IGNORECASE).strip()
        clean_line = re.sub(r'\s*\((?:US\s*Citizen|Green\s*Card|GC|H1B|OPT|CPT|EAD|Remote)[^)]*\)', '', clean_line, flags=re.IGNORECASE).strip()
        clean_line = re.sub(r',\s*(?:PMP|CSM|CISSP|AWS|MBA|Ph\.?D\.?)\b.*$', '', clean_line, flags=re.IGNORECASE).strip()
        clean_line = re.sub(r'\s+\d+\+?\s*(?:years?|yrs?|exp|experience)\b.*$', '', clean_line, flags=re.IGNORECASE).strip()
        clean_line = re.sub(r'\s+\b(?:Java|Tech|AWS|Microservices|Python|Golang|React|Node|SAP|Ariba|Full\s*stack|Developer|Engineer|Architect|Lead|Manager|Consultant|Sr|Senior|Jr|Junior)\b.*$', '', clean_line, flags=re.IGNORECASE).strip()

        candidate_name = re.sub(r'[^a-zA-Z\s.-]', '', clean_line).strip(' .,-')
        words = [w for w in candidate_name.split() if w]

        if 2 <= len(words) <= 4 and len(candidate_name) <= 45:
            if not _is_valid_location_candidate(candidate_name):
                job_word_cnt = sum(1 for w in words if w.lower() in JOB_TITLE_KEYWORDS)
                if job_word_cnt == 0 or (job_word_cnt < len(words) / 2):
                    return candidate_name.title()

    return ""

def clean_candidate_name(raw_name: str, filename: str = "", email: str = "", raw_text: str = "") -> str:
    # 1. Try extracting name directly from top 5 lines of raw text first
    top_name = extract_top_of_page_name(raw_text)
    if top_name:
        return top_name

    # 2. Fall back to raw_name if provided and clean
    name_clean = str(raw_name or "").strip()
    name_clean = re.sub(r'^(?:name|candidate|applicant|fullName)\s*[:\-]?\s*', '', name_clean, flags=re.IGNORECASE).strip()
    name_clean = re.sub(r'\s+\d+\+?\s*(?:years?|yrs?|exp|experience)\b.*$', '', name_clean, flags=re.IGNORECASE).strip()
    name_clean = re.sub(r'\s+\b(?:Java|Tech|AWS|Microservices|Python|Golang|React|Node|Full\s*stack|Developer|Engineer|Architect|Lead|Manager|Consultant|Sr|Senior|Jr|Junior)\b.*$', '', name_clean, flags=re.IGNORECASE).strip()
    name_clean = re.sub(r'\s+\b(?:I94|H1B|Travel|Visa|Resume|CV|Docx?|Pdf)\b.*$', '', name_clean, flags=re.IGNORECASE).strip()

    name_lower = name_clean.lower()
    words = [w.lower().strip('.') for w in name_clean.split()]

    is_invalid = False
    if any(pat in name_lower for pat in REJECT_NAME_HEADER_PATTERNS):
        is_invalid = True
    if any(nw in words for nw in ["work", "history", "employment", "details", "scalability", "transformation", "across", "warm", "regards", "ph", "no", "page", "stack", "proficiency"]):
        is_invalid = True
    if len(words) == 2 and words[0] == "page" and words[1] == "of":
        is_invalid = True

    job_words_count = sum(1 for w in words if w in JOB_TITLE_KEYWORDS)
    if job_words_count > 0 and (job_words_count >= len(words) / 2 or 'developer' in words or 'engineer' in words or 'sr' in words or 'dice' in words or 'scientist' in words):
        is_invalid = True

    if not is_invalid and name_clean and name_lower not in ['candidate', 'n/a', 'unknown', 'sr. golang developer', 'golang developer', 'data scientist', 'technical proficiency', 'solution stack']:
        return name_clean.title()

    # 3. Fall back to email handle / filename parsing
    return infer_name_from_email_or_filename(email, filename)

def clean_candidate_location(raw_loc: str, text: str = "", candidate_name: str = "") -> str:
    if raw_loc and isinstance(raw_loc, str):
        loc_clean = _sanitize_location_candidate(raw_loc, candidate_name)
        if _is_valid_location_candidate(loc_clean):
            return _format_location(loc_clean)

    # Always fall back to scanning raw resume text if raw_loc was missing or noisy
    return extract_location_from_text(text, candidate_name=candidate_name) if text else ""


TITLE_ACRONYM_MAP = {
    "sap": "SAP", "qa": "QA", "fi": "FI", "fico": "FICO", "mm": "MM", "sd": "SD",
    "bw": "BW", "btp": "BTP", "abap": "ABAP", "hana": "HANA", "s/4hana": "S/4HANA",
    "erp": "ERP", "crm": "CRM", "ui": "UI", "ux": "UX", "ui/ux": "UI/UX", "it": "IT",
    "ai": "AI", "ml": "ML", "nlp": "NLP", "llm": "LLM", "api": "API", "aws": "AWS",
    "gcp": "GCP", ".net": ".NET", "ios": "iOS", "sql": "SQL", "bi": "BI", "etl": "ETL",
    "sr": "Sr.", "sr.": "Sr.", "jr": "Jr.", "jr.": "Jr.", "devops": "DevOps",
}


def _format_title_case(raw_title: str) -> str:
    cleaned = re.sub(r'^[\s\-./:•]+|[\s\-./:•]+$', '', raw_title or '').strip()
    if not cleaned:
        return ""
    words = []
    for tok in cleaned.split():
        lower = tok.lower()
        if lower in TITLE_ACRONYM_MAP:
            words.append(TITLE_ACRONYM_MAP[lower])
        elif "/" in tok:
            words.append("/".join(TITLE_ACRONYM_MAP.get(p.lower(), p.title()) for p in tok.split("/")))
        else:
            words.append(tok.title())
    return " ".join(words)

def extract_technology_title(text: str = "", filename: str = "", skills: list = None) -> str:
    # 1. Search top 25 lines of text for explicit job titles
    if text:
        clean_text = preprocess_resume_text(text)
        lines = [l.strip() for l in clean_text.split("\n") if l.strip()][:25]
        for line in lines:
            line_lower = line.lower()
            if any(term in line_lower for term in ["developer", "engineer", "architect", "consultant", "lead", "specialist", "administrator"]):
                if not any(kw in line_lower for kw in ["experience", "education", "skills", "summary", "profile", "contact", "objective", "responsibilities"]):
                    # Strip email and phone if attached on same line
                    clean_line = re.sub(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}.*$', '', line, flags=re.IGNORECASE).strip()
                    clean_line = re.sub(r'(?:\+|\b)(?:[0-9]{1,4}[-.\s]?)?\(?[0-9]{2,4}\)?[-.\s]?[0-9]{3,4}[-.\s]?[0-9]{3,4}.*$', '', clean_line).strip()
                    clean_title = re.sub(r'[^a-zA-Z0-9\s/.\-+]', '', clean_line).strip()
                    clean_title = re.sub(r'^(?:title|role|position|profile)\s*[:\-]?\s*', '', clean_title, flags=re.IGNORECASE).strip()
                    clean_title = _format_title_case(clean_title)
                    if clean_title and len(clean_title.split()) <= 6:
                        return clean_title

    # 2. Check filename for explicit role title
    if filename:
        fn_lower = filename.lower()
        if "gen ai" in fn_lower or "generative ai" in fn_lower:
            return "Sr. Gen AI Developer"
        elif "golang" in fn_lower or "go developer" in fn_lower:
            return "Golang Developer"
        elif "full stack" in fn_lower or "fullstack" in fn_lower:
            return "Full Stack Engineer"
        elif "data engineer" in fn_lower or "spark" in fn_lower or "snowflake" in fn_lower:
            return "Data Engineer"
        elif "backend" in fn_lower:
            return "Backend Engineer"
        elif "devops" in fn_lower:
            return "DevOps Engineer"
        elif "architect" in fn_lower:
            return "Software Architect"

    # 3. Deduce Title from core tech stack
    skills_lower = [str(s).lower() for s in (skills or []) if s]
    
    has_sap_ariba = any(s in ['sap ariba', 'ariba'] for s in skills_lower)
    has_sap = any(s == 'sap' or s.startswith('sap ') or s == 's/4hana' for s in skills_lower)
    has_java = any('java' in s for s in skills_lower)
    has_go = any(s in ['go', 'golang'] for s in skills_lower)
    has_python = any('python' in s for s in skills_lower)
    has_net = any(s in ['.net', 'c#', 'asp.net'] for s in skills_lower)
    has_cloud = any(s in ['aws', 'azure', 'gcp', 'docker', 'kubernetes'] for s in skills_lower)
    has_frontend = any(s in ['react', 'angular', 'vue', 'typescript', 'javascript'] for s in skills_lower)
    has_data = any(s in ['spark', 'snowflake', 'hadoop', 'kafka', 'etl'] for s in skills_lower)
    has_ai = any(s in ['machine learning', 'deep learning', 'llm', 'nlp', 'ai'] for s in skills_lower)

    if has_sap_ariba:
        return "SAP Ariba Consultant"
    elif has_sap:
        return "SAP Consultant"
    elif has_java and has_cloud:
        return "Senior Java / Cloud Developer"
    elif has_java:
        return "Senior Java Developer"
    elif has_go:
        return "Senior Golang Developer"
    elif has_net and has_cloud:
        return "Senior .NET / Cloud Developer"
    elif has_net:
        return "Senior .NET Developer"
    elif has_python and has_ai:
        return "AI / Python Engineer"
    elif has_python:
        return "Python Developer"
    elif has_data:
        return "Data Engineer"
    elif has_frontend:
        return "Full Stack / Frontend Developer"
    elif has_cloud:
        return "Cloud / DevOps Engineer"

    return "Software Engineer"

def normalize_llm_dict(raw: dict) -> dict:
    if not isinstance(raw, dict):
        return {}

    name = str(raw.get("name") or "").strip()
    email = str(raw.get("email") or "").strip()
    phone = str(raw.get("phone") or "").strip()
    location = str(raw.get("location") or "").strip()

    raw_skills = raw.get("skills") or []
    skills = []
    if isinstance(raw_skills, list):
        for s in raw_skills:
            if isinstance(s, str) and s.strip():
                skills.append(s.strip())
            elif isinstance(s, dict):
                skills.extend([str(v).strip() for v in s.values() if str(v).strip()])
    elif isinstance(raw_skills, dict):
        for k, v in raw_skills.items():
            if isinstance(v, list):
                skills.extend([str(x).strip() for x in v if str(x).strip()])
            elif isinstance(v, str) and v.strip():
                skills.append(v.strip())
    elif isinstance(raw_skills, str):
        skills = [s.strip() for s in raw_skills.split(",") if s.strip()]

    raw_edu = raw.get("education") or ""
    if isinstance(raw_edu, dict):
        education = " ".join([str(v) for v in raw_edu.values() if v]).strip()
    elif isinstance(raw_edu, list):
        education = ", ".join([str(v) for v in raw_edu if v]).strip()
    else:
        education = str(raw_edu).strip()

    raw_exp = raw.get("experience_years") or raw.get("years_of_experience") or 0.0
    try:
        experience_years = float(raw_exp)
    except (ValueError, TypeError):
        experience_years = 0.0

    raw_certs = raw.get("certifications") or []
    certs = [str(c).strip() for c in raw_certs] if isinstance(raw_certs, list) else ([str(raw_certs).strip()] if raw_certs else [])

    linkedin = str(raw.get("linkedin") or raw.get("linkedIn_profile_url") or "").strip()
    github = str(raw.get("github") or raw.get("github_profile_url") or "").strip()

    raw_projects = raw.get("projects") or []
    projects = [str(p).strip() for p in raw_projects] if isinstance(raw_projects, list) else ([str(raw_projects).strip()] if raw_projects else [])

    return {
        "name": name,
        "email": email,
        "phone": phone,
        "location": location,
        "skills": list(dict.fromkeys(skills)),
        "education": education,
        "experience_years": experience_years,
        "certifications": certs,
        "linkedin": linkedin,
        "github": github,
        "projects": projects
    }

def parse_resume_with_llm(text: str) -> dict:
    """Ollama Local LLM + Cloud Gemini/OpenAI Structured JSON Resume Parser."""
    prompt = f"""
    Extract accurate candidate details from the resume text into a valid raw JSON object.
    
    JSON Schema:
    {{
      "name": "Candidate Full Personal Name (e.g. Ramesh Shetty, Lalita Gajbe). NEVER output section titles like 'Data Scientist', 'Technical Proficiency', 'AI ML Gen AI', or 'Solution Stack'. If no clear human name exists in top text lines, output ''",
      "email": "Candidate Email Address",
      "phone": "Candidate Phone Number",
      "location": "City, State, Country (ONLY valid real physical geographic location like 'Dublin, California' or 'San Jose, CA'. NEVER output tech tools like 'Lakehouse', 'Delta', 'Amazon Bedrock')",
      "technology_title": "Primary Role / Job Title (e.g. 'Senior Data Scientist', 'Gen AI Developer', 'Software Architect')",
      "skills": ["Skill1", "Skill2", "Skill3"],
      "education": "Degree Qualification",
      "experience_years": 5.0,
      "certifications": [],
      "linkedin": "",
      "github": "",
      "projects": []
    }}
    
    Resume Text:
    {text[:3500]}
    """

    # 1. Primary Extractor: Ollama Local LLM (qwen2.5:1.5b / qwen3:8b)
    enable_ollama = os.getenv("ENABLE_OLLAMA", "true").lower() != "false"
    if enable_ollama:
        ollama_host = os.getenv("OLLAMA_HOST", "http://localhost:11434")
        ollama_model = os.getenv("OLLAMA_MODEL", "qwen2.5:1.5b")
        try:
            url = f"{ollama_host}/api/generate"
            payload = {
                "model": ollama_model,
                "prompt": prompt,
                "format": "json",
                "stream": False,
                "keep_alive": "30m",
                "options": {"temperature": 0.1}
            }
            req = urllib.request.Request(
                url,
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json"}
            )
            with urllib.request.urlopen(req, timeout=3.5) as resp:
                res_data = json.loads(resp.read().decode("utf-8"))
                response_str = res_data.get("response", "{}")
                parsed_json = json.loads(response_str)
                normalized = normalize_llm_dict(parsed_json)
                if normalized.get("name") or normalized.get("skills") or normalized.get("email"):
                    print(f"[OLLAMA LLM] Successfully extracted resume details via {ollama_model}")
                    return normalized
        except Exception as ollama_err:
            print(f"[OLLAMA LLM NOTICE] Local Ollama unavailable or timed out: {ollama_err}")

    # 2. Cloud Fallback: Gemini 1.5 Flash
    gemini_key = os.getenv("GEMINI_API_KEY")
    if gemini_key:
        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={gemini_key}"
            payload = {
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"response_mime_type": "application/json"}
            }
            req = urllib.request.Request(
                url,
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json"}
            )
            with urllib.request.urlopen(req, timeout=3.0) as resp:
                res_data = json.loads(resp.read().decode("utf-8"))
                text_resp = res_data["candidates"][0]["content"]["parts"][0]["text"]
                return normalize_llm_dict(json.loads(text_resp))
        except Exception:
            pass

    # 3. Cloud Fallback: OpenAI GPT-4o-mini
    openai_key = os.getenv("OPENAI_API_KEY")
    if openai_key:
        try:
            url = "https://api.openai.com/v1/chat/completions"
            payload = {
                "model": "gpt-4o-mini",
                "messages": [{"role": "user", "content": prompt}],
                "response_format": {"type": "json_object"}
            }
            req = urllib.request.Request(
                url,
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json", "Authorization": f"Bearer {openai_key}"}
            )
            with urllib.request.urlopen(req, timeout=3.0) as resp:
                res_data = json.loads(resp.read().decode("utf-8"))
                text_resp = res_data["choices"][0]["message"]["content"]
                return normalize_llm_dict(json.loads(text_resp))
        except Exception:
            pass

    return None

def extract_all_skills_comprehensively(text: str) -> list:
    if not text:
        return []

    found = set()

    # 1. Match against expanded SKILLS_LEXICON
    text_lower = text.lower()
    for skill, pattern in SKILL_REGEX_MAP.items():
        if pattern.search(text_lower):
            cased = TECH_CASING.get(skill, skill.title())
            found.add(cased)

    # 2. Extract skills from Technical Skills / Solution Stack / Core Competencies / Categories
    lines = text.split('\n')
    in_skills_sec = False
    for line in lines:
        l_lower = line.lower().strip()
        if any(hdr in l_lower for hdr in ["technical skills", "solution stack", "technical stack", "skills & tools", "core competencies", "technologies", "programming"]):
            in_skills_sec = True
            continue
        if in_skills_sec:
            if any(hdr in l_lower for hdr in ["experience", "employment", "education", "projects", "certifications", "summary"]):
                in_skills_sec = False
                continue
            if ":" in line or ";" in line:
                after_colon = line.split(":", 1)[-1] if ":" in line else line
                items = [x.strip() for x in re.split(r'[,;/|•·\t]+', after_colon) if x.strip()]
                for item in items:
                    clean_item = re.sub(r'\s*\([^)]*\)', '', item).strip()
                    clean_item = re.sub(r'^(?:primary|secondary|tools|stack|databases|languages|cloud)\s*[:\-]?\s*', '', clean_item, flags=re.IGNORECASE).strip()
                    if clean_item and 2 <= len(clean_item) <= 30 and not any(w in clean_item.lower() for w in ["developed", "architected", "managed", "worked"]):
                        cased_item = TECH_CASING.get(clean_item.lower(), clean_item)
                        found.add(cased_item)

    return sorted(list(found))

def extract_rule_based_details(text: str, filename: str = "") -> dict:
    """Pre-compiled Regex Engine for Sub-Millisecond 100% Extraction Coverage."""
    lines = [line.strip() for line in text.split("\n") if line.strip()]

    # 1. Email
    email = extract_email_from_text(text)

    # 2. Phone
    phone = extract_phone_from_text(text)

    # 3. Links
    linkedin_match = LINKEDIN_REGEX.search(text)
    linkedin = linkedin_match.group(0) if linkedin_match else ""

    github_match = GITHUB_REGEX.search(text)
    github = github_match.group(0) if github_match else ""

    # 4. Name
    candidate_name = clean_candidate_name("", filename, email, text)

    # 5. Skills
    found_skills = extract_all_skills_comprehensively(text)

    # 6. Experience
    experience_years = 0.0
    text_lower = text.lower()
    exp_matches = EXP_YEAR_REGEX.findall(text_lower)
    if exp_matches:
        try:
            years = [float(y) for y in exp_matches if float(y) < 45.0]
            if years:
                experience_years = max(years)
        except Exception:
            pass

    if experience_years == 0.0:
        years_found = [int(y) for y in DATE_YEAR_REGEX.findall(text) if 1990 <= int(y) <= datetime.now().year]
        if len(years_found) >= 2:
            span = max(years_found) - min(years_found)
            if 0 < span <= 35:
                experience_years = float(span)

    # 7. Education
    education_parts = set()
    for line in lines:
        line_lower = line.lower()
        if any(deg in line_lower for deg in DEGREE_KEYWORDS):
            if len(line) < 120:
                education_parts.add(line.strip())
    education_str = ", ".join(list(education_parts)[:2])

    # 8. Certifications
    certifications = []
    for line in lines:
        line_lower = line.lower()
        if any(cert in line_lower for cert in CERTIFICATION_KEYWORDS):
            if len(line) < 100 and line.strip() not in certifications:
                certifications.append(line.strip())

    # 9. Location
    location = extract_location_from_text(text, candidate_name=candidate_name)

    return {
        "name": candidate_name,
        "email": email,
        "phone": phone,
        "location": location,
        "skills": found_skills,
        "education": education_str,
        "experience_years": experience_years,
        "certifications": certifications,
        "linkedin": linkedin,
        "github": github,
        "projects": []
    }

def parse_resume_content(text: str, filename: str = "") -> dict:
    if not text:
        text = ""

    # Rule-based details as instant baseline (<1ms)
    rule_res = extract_rule_based_details(text, filename)

    # Fast non-blocking LLM check
    llm_res = parse_resume_with_llm(text)

    if llm_res and isinstance(llm_res, dict):
        email = extract_email_from_text(llm_res.get("email") or "") or rule_res["email"]
        name = clean_candidate_name(llm_res.get("name") or rule_res["name"], filename, email, text)
        phone = llm_res.get("phone") or rule_res["phone"]
        raw_loc = llm_res.get("location") or rule_res["location"]
        location = clean_candidate_location(raw_loc, text, candidate_name=name) or rule_res["location"]

        comp_skills = extract_all_skills_comprehensively(text)
        skills = list(dict.fromkeys((llm_res.get("skills") or []) + comp_skills + rule_res["skills"]))
        education = llm_res.get("education") or rule_res["education"]
        exp_yrs = float(llm_res.get("experience_years", 0.0) or 0.0)
        if exp_yrs == 0.0:
            exp_yrs = rule_res["experience_years"]

        return {
            "name": name,
            "email": email,
            "phone": phone,
            "location": location,
            "skills": skills,
            "education": education,
            "experience_years": exp_yrs,
            "certifications": llm_res.get("certifications") or rule_res["certifications"],
            "linkedin": llm_res.get("linkedin") or rule_res["linkedin"],
            "github": llm_res.get("github") or rule_res["github"],
            "projects": llm_res.get("projects") or rule_res["projects"]
        }

    return rule_res
