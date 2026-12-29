"""Transactional email sender supporting Resend HTTPS API and SMTP TLS/SSL."""

from __future__ import annotations

import html
import logging
import smtplib
import ssl
from email.message import EmailMessage

import requests

from app.config import settings

logger = logging.getLogger(__name__)


def _build_reset_email_bodies(
    *,
    full_name: str,
    reset_url: str,
    expires_minutes: int,
) -> tuple[str, str]:
    safe_name = html.escape(full_name or "there")
    safe_url = html.escape(reset_url, quote=True)

    text_body = (
        f"Hi {full_name or 'there'},\n\n"
        "We received a request to reset your EchoSight password.\n"
        f"Open the link below within {expires_minutes} minutes to choose a new password:\n\n"
        f"{reset_url}\n\n"
        "If you did not request this change, you can safely ignore this email — your password will stay unchanged.\n\n"
        "— EchoSight Solaris"
    )

    html_body = f"""<!doctype html>
<html lang="en">
  <body style="margin:0;padding:32px 16px;background-color:#0B0A09;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#FAF6F0;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background-color:#13110E;border:1px solid rgba(232,184,109,0.28);border-radius:16px;overflow:hidden;">
      <tr>
        <td style="height:2px;background:linear-gradient(90deg,transparent,#E8B86D,transparent);"></td>
      </tr>
      <tr>
        <td style="padding:32px 28px;">
          <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#E8B86D;font-weight:600;margin-bottom:10px;">
            EchoSight Solaris · Security
          </div>
          <h1 style="margin:0 0 12px;font-size:22px;line-height:1.25;color:#FAF6F0;font-weight:700;">
            Reset your password
          </h1>
          <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#C7BFB4;">
            Hi {safe_name}, we received a request to reset your EchoSight account password. Click the button below within <strong style="color:#F5D799;">{expires_minutes} minutes</strong> to set a new password.
          </p>
          <p style="margin:0 0 24px;">
            <a href="{safe_url}" style="display:inline-block;padding:12px 24px;border-radius:10px;background:linear-gradient(115deg,#F5D799,#E8B86D,#C88A3E);color:#0B0A09;text-decoration:none;font-size:14px;font-weight:700;">
              Set New Password &rarr;
            </a>
          </p>
          <p style="margin:0 0 10px;font-size:12px;line-height:1.5;color:#8E867B;">
            Or copy and paste this link into your browser:
          </p>
          <p style="margin:0 0 22px;padding:10px 12px;background-color:#090807;border:1px solid rgba(250,246,240,0.09);border-radius:8px;word-break:break-all;font-size:11px;color:#F5D799;">
            {safe_url}
          </p>
          <hr style="border:none;border-top:1px solid rgba(250,246,240,0.08);margin:0 0 16px;" />
          <p style="margin:0;font-size:11px;line-height:1.5;color:#8E867B;">
            If you did not request a password reset, you can safely ignore this email. This link can only be used once.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>"""
    return text_body, html_body


def _send_via_resend(to_email: str, subject: str, text_body: str, html_body: str) -> bool:
    resp = requests.post(
        "https://api.resend.com/emails",
        headers={
            "Authorization": f"Bearer {settings.RESEND_API_KEY.strip()}",
            "Content-Type": "application/json",
        },
        json={
            "from": settings.MAIL_FROM.strip(),
            "to": [to_email],
            "subject": subject,
            "text": text_body,
            "html": html_body,
        },
        timeout=10,
    )
    if resp.status_code not in (200, 201, 202):
        logger.warning("Resend API returned HTTP %s during password reset dispatch.", resp.status_code)
        return False
    return True


def _send_via_smtp(to_email: str, subject: str, text_body: str, html_body: str) -> bool:
    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = settings.MAIL_FROM.strip() or settings.SMTP_USER.strip()
    msg["To"] = to_email
    msg.set_content(text_body)
    msg.add_alternative(html_body, subtype="html")

    host = settings.SMTP_HOST.strip()
    port = int(settings.SMTP_PORT)
    context = ssl.create_default_context()

    if port == 465:
        with smtplib.SMTP_SSL(host, port, timeout=10, context=context) as server:
            server.login(settings.SMTP_USER.strip(), settings.SMTP_PASSWORD)
            server.send_message(msg)
    else:
        with smtplib.SMTP(host, port, timeout=10) as server:
            if settings.SMTP_USE_TLS:
                server.starttls(context=context)
            server.login(settings.SMTP_USER.strip(), settings.SMTP_PASSWORD)
            server.send_message(msg)
    return True


def send_password_reset_email(
    *,
    to_email: str,
    full_name: str,
    reset_url: str,
    expires_minutes: int,
) -> tuple[bool, str]:
    """Dispatch password reset link via configured provider. Returns (sent, provider)."""
    provider = settings.email_provider
    if provider == "unconfigured":
        logger.warning("Password reset requested while email provider is unconfigured.")
        return False, "unconfigured"

    subject = "Reset your EchoSight password"
    text_body, html_body = _build_reset_email_bodies(
        full_name=full_name,
        reset_url=reset_url,
        expires_minutes=expires_minutes,
    )
    try:
        if provider == "resend":
            return _send_via_resend(to_email, subject, text_body, html_body), "resend"
        return _send_via_smtp(to_email, subject, text_body, html_body), "smtp"
    except Exception as exc:
        logger.warning("Password reset email dispatch failed via %s: %s", provider, exc.__class__.__name__)
        return False, provider
