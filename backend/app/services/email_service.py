import html
import json
import urllib.request
import urllib.error
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.core.config import settings


def _clean_resend_senders() -> list[str]:
    sender_candidates = [
        settings.RESEND_FROM_EMAIL,
        "AI Resume Analyzer <onboarding@airesumeanalyzer.com>",
        "AI Resume Analyzer <noreply@airesumeanalyzer.com>",
    ]
    clean_senders = []
    for sender in sender_candidates:
        if sender and sender not in clean_senders and "resend.dev" not in sender:
            clean_senders.append(sender)
    return clean_senders or ["AI Resume Analyzer <onboarding@airesumeanalyzer.com>"]


def _send_via_smtp(to_email: str, subject: str, html_content: str, reply_to: str = "") -> dict:
    if not settings.SMTP_USERNAME or not settings.SMTP_PASSWORD:
        print(f"[SMTP NOTICE] SMTP credentials not set. Logging email '{subject}' for {to_email}.")
        return {"status": "logged_only", "to": to_email}

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = settings.SMTP_USERNAME
        msg["To"] = to_email
        if reply_to:
            msg["Reply-To"] = reply_to
        msg.attach(MIMEText(html_content, "html"))

        with smtplib.SMTP(settings.SMTP_SERVER, settings.SMTP_PORT, timeout=10) as server:
            server.starttls()
            server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            server.sendmail(settings.SMTP_USERNAME, [to_email], msg.as_string())
            print(f"[SMTP SUCCESS] Successfully sent email via SMTP to {to_email}")
            return {"status": "sent_via_smtp", "to": to_email}
    except Exception as e:
        print(f"[SMTP FAILURE] Error sending via SMTP: {e}")
        return {"status": "smtp_failed", "to": to_email, "error": str(e)}


def _dispatch_email(to_email: str, subject: str, html_content: str, reply_to: str = "") -> dict:
    """Send HTML email via Resend API with SMTP fallback."""
    api_key = settings.RESEND_API_KEY
    if not api_key:
        return _send_via_smtp(to_email, subject, html_content, reply_to=reply_to)

    last_error = None
    for sender_email in _clean_resend_senders():
        payload: dict = {
            "from": sender_email,
            "to": [to_email],
            "subject": subject,
            "html": html_content,
        }
        if reply_to:
            payload["reply_to"] = reply_to

        try:
            req = urllib.request.Request(
                "https://api.resend.com/emails",
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                    "User-Agent": "AI-Resume-Analyzer/1.0",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=10) as response:
                res_body = json.loads(response.read().decode("utf-8"))
                return {"status": "sent", "resend_id": res_body.get("id"), "to": to_email, "from": sender_email}
        except urllib.error.HTTPError as e:
            last_error = e.read().decode("utf-8")
        except Exception as e:
            last_error = str(e)

    print(f"[RESEND ALL FAILED] Attempting SMTP fallback for {to_email}. Last error: {last_error}")
    return _send_via_smtp(to_email, subject, html_content, reply_to=reply_to)


def send_smtp_fallback_email(to_email: str, otp_code: str) -> dict:
    """Sends OTP email via SMTP server if Resend limits apply."""
    html_content = f"""
    <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; background-color: #FAF6F1; border-radius: 16px; border: 1px solid #E8E2D9;">
      <div style="text-align: center; margin-bottom: 20px;">
        <h1 style="color: #0F2C59; font-size: 22px; margin: 0; font-weight: 900; text-transform: uppercase;">AI Resume Analyzer</h1>
        <p style="color: #60534A; font-size: 12px; margin-top: 4px; font-weight: 600;">Email Verification System</p>
      </div>
      <div style="background-color: #FFFFFF; padding: 20px; border-radius: 12px; border: 1px solid #E2D7CB; text-align: center;">
        <p style="color: #2B241F; font-size: 13px; font-weight: 700; margin-bottom: 12px;">Your 6-Digit Email Verification OTP Code:</p>
        <div style="font-family: monospace; font-size: 32px; font-weight: 900; color: #0047AB; letter-spacing: 6px; padding: 12px; background-color: #EFE7DE; border-radius: 8px; display: inline-block;">
          {otp_code}
        </div>
        <p style="color: #8C7E72; font-size: 11px; margin-top: 14px;">This code is valid for 10 minutes. Do not share this OTP with anyone.</p>
      </div>
    </div>
    """
    res = _send_via_smtp(to_email, f"Your Verification OTP Code: {otp_code}", html_content)
    if res.get("status") in ("logged_only", "smtp_failed"):
        res["otp"] = otp_code
    return res


def send_resend_otp_email(to_email: str, otp_code: str) -> dict:
    """Sends transactional OTP verification email via Resend REST API with SMTP fallback."""
    html_content = f"""
    <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; background-color: #FAF6F1; border-radius: 16px; border: 1px solid #E8E2D9;">
      <div style="text-align: center; margin-bottom: 20px;">
        <h1 style="color: #0F2C59; font-size: 22px; margin: 0; font-weight: 900; text-transform: uppercase;">AI Resume Analyzer</h1>
        <p style="color: #60534A; font-size: 12px; margin-top: 4px; font-weight: 600;">Email Verification System</p>
      </div>

      <div style="background-color: #FFFFFF; padding: 20px; border-radius: 12px; border: 1px solid #E2D7CB; text-align: center;">
        <p style="color: #2B241F; font-size: 13px; font-weight: 700; margin-bottom: 12px;">Your 6-Digit Email Verification OTP Code:</p>
        <div style="font-family: monospace; font-size: 32px; font-weight: 900; color: #0047AB; letter-spacing: 6px; padding: 12px; background-color: #EFE7DE; border-radius: 8px; display: inline-block;">
          {otp_code}
        </div>
        <p style="color: #8C7E72; font-size: 11px; margin-top: 14px;">This code is valid for 10 minutes. Do not share this OTP with anyone.</p>
      </div>

      <div style="text-align: center; margin-top: 20px; color: #8C7E72; font-size: 11px;">
        <p>© {settings.PROJECT_NAME}. Email Verification Service.</p>
      </div>
    </div>
    """
    return _dispatch_email(to_email, f"Your Verification OTP Code: {otp_code}", html_content)


def send_faq_inquiry_email(sender_name: str, sender_email: str, question: str) -> dict:
    """Forward a visitor FAQ question cleanly to the admin support inbox."""
    admin_recipients = [e.strip() for e in (settings.ADMIN_EMAIL or "").split(",") if e.strip()]
    to_email = admin_recipients[0] if admin_recipients else "jitendarendla@gmail.com"

    safe_name = html.escape(sender_name)
    safe_email = html.escape(sender_email)
    safe_question = html.escape(question).replace("\n", "<br/>")

    html_content = f"""
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; background-color: #fafafa; border-radius: 12px; border: 1px solid #e5e5e5;">
      <h2 style="color: #171717; font-size: 18px; margin: 0 0 8px 0;">New FAQ Question — {html.escape(settings.PROJECT_NAME)}</h2>
      <p style="color: #525252; font-size: 13px; margin: 0 0 16px 0;">Submitted from the home page FAQ form.</p>
      <div style="background-color: #ffffff; padding: 16px; border-radius: 8px; border: 1px solid #e5e5e5;">
        <p style="margin: 0 0 8px 0; font-size: 13px; color: #171717;"><strong>From:</strong> {safe_name} ({safe_email})</p>
        <p style="margin: 0; font-size: 14px; color: #262626; line-height: 1.6;">{safe_question}</p>
      </div>
    </div>
    """
    return _dispatch_email(
        to_email=to_email,
        subject=f"FAQ Inquiry from {sender_name}",
        html_content=html_content,
        reply_to=sender_email,
    )
