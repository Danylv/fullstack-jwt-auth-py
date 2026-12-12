import logging
import smtplib
import ssl
from email.message import EmailMessage

from .config import settings

log = logging.getLogger("uvicorn.error")


def _send(msg: EmailMessage) -> None:
    context = ssl.create_default_context()

    if settings.smtp_port == 465:
        # Port 465: TLS from the very start of the connection
        with smtplib.SMTP_SSL(
            settings.smtp_host, settings.smtp_port, timeout=15, context=context
        ) as smtp:
            smtp.login(settings.smtp_user, settings.smtp_password)
            smtp.send_message(msg)
    else:
        # Port 587: standard SSL connection
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as smtp:
            smtp.starttls(context=context)
            smtp.login(settings.smtp_user, settings.smtp_password)
            smtp.send_message(msg)


def send_activation_email(to: str, activation_link: str) -> None:
    url = f"{settings.api_url}/api/activate/{activation_link}"

    if not settings.smtp_host:
        # Development mode: SMTP is not configured, a link is displayed in the console
        log.warning("Activation link for %s: %s", to, url)
        return

    msg = EmailMessage()
    msg["Subject"] = "Account activation"
    msg["From"] = settings.smtp_from or settings.smtp_user
    msg["To"] = to
    msg.set_content(f"To activate your account, click the link:\n{url}")
    msg.add_alternative(
        f'<h2>To activate your account, click the link</h2><a href="{url}">{url}</a>',
        subtype="html",
    )

    try:
        _send(msg)
    except Exception:
        log.exception("Unable to send an email to %s", to)