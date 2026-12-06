import logging
import smtplib
from email.message import EmailMessage

from .config import settings

log = logging.getLogger("uvicorn.error")


def send_activation_email(to: str, activation_link: str) -> None:
    url = f"{settings.api_url}/api/activate/{activation_link}"

    if not settings.smtp_host:
        # if smtp not placed shows link in cmd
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
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as smtp:
            smtp.starttls()
            smtp.login(settings.smtp_user, settings.smtp_password)
            smtp.send_message(msg)
    except Exception:
        log.exception("Unable to send an email to %s", to)
