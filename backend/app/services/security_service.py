import os
import re
from fastapi import UploadFile
from app.core.config import settings

MALICIOUS_SIGNATURES = {
    b"MZ": "EXE/DLL",
    b"\x7fELF": "ELF Executable",
    b"#!": "Shell/Script",
}

def _safe_quarantine_name(filename: str) -> str:
    base = os.path.basename(filename or "unknown")
    return re.sub(r"[^a-zA-Z0-9._-]+", "_", base).strip("._") or "blocked_file"

def validate_and_scan_file(file: UploadFile) -> tuple[bool, str]:
    raw_name = getattr(file, "filename", None) or ""
    clean_filename = os.path.basename(raw_name)
    if not clean_filename:
        return False, "Missing filename."

    ext = clean_filename.rsplit(".", 1)[-1].lower() if "." in clean_filename else ""
    if ext not in settings.ALLOWED_EXTENSIONS:
        return False, f"Invalid file extension '.{ext}'. Allowed: PDF, DOC, DOCX, TXT."

    # Check size safely
    file.file.seek(0, os.SEEK_END)
    size = file.file.tell()
    file.file.seek(0)

    if size <= 0:
        return False, "Uploaded file is empty."

    if size > settings.MAX_FILE_SIZE_MB * 1024 * 1024:
        return False, f"File size exceeds maximum allowed limit of {settings.MAX_FILE_SIZE_MB} MB."

    header = file.file.read(1024)
    file.file.seek(0)

    # Check for executable or script magic bytes
    for sig, sig_type in MALICIOUS_SIGNATURES.items():
        if header.startswith(sig):
            os.makedirs(settings.QUARANTINE_DIR, exist_ok=True)
            quarantine_path = os.path.join(
                settings.QUARANTINE_DIR,
                f"QUARANTINED_{_safe_quarantine_name(clean_filename)}"
            )
            with open(quarantine_path, "wb") as qf:
                qf.write(file.file.read())
            file.file.seek(0)
            return False, f"Malicious signature detected ({sig_type}). File quarantined."

    # Verify container signature matches extension
    trimmed_header = header.lstrip(b"\xef\xbb\xbf \t\r\n")
    if ext == "pdf" and not trimmed_header.startswith(b"%PDF"):
        return False, "Invalid PDF signature."
    if ext == "docx" and not header.startswith(b"PK"):
        return False, "Invalid DOCX archive signature."

    return True, "File is safe."
