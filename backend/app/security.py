import base64
import hashlib
import uuid
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt

from .config import settings
from .models import User

ALGORITHM = "HS256"


def _prehash(password: str) -> bytes:
    # bcrypt accept 72 byte, so at first hash with sha256
    return base64.b64encode(hashlib.sha256(password.encode("utf-8")).digest())


def hash_password(password: str) -> str:
    return bcrypt.hashpw(_prehash(password), bcrypt.gensalt()).decode()


def verify_password(password: str, password_hash: str) -> bool:
    return bcrypt.checkpw(_prehash(password), password_hash.encode())


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def create_access_token(user: User) -> str:
    exp = datetime.now(timezone.utc) + timedelta(
        minutes=settings.access_token_expire_minutes
    )
    payload = {
        "sub": str(user.id),
        "email": user.email,
        "type": "access",
        "exp": exp,
    }
    return jwt.encode(payload, settings.jwt_access_secret, algorithm=ALGORITHM)


def create_refresh_token(user: User) -> tuple[str, datetime]:
    exp = datetime.now(timezone.utc) + timedelta(days=settings.refresh_token_expire_days)
    payload = {
        "sub": str(user.id),
        "type": "refresh",
        "jti": uuid.uuid4().hex,
        "exp": exp,
    }
    token = jwt.encode(payload, settings.jwt_refresh_secret, algorithm=ALGORITHM)
    return token, exp


def decode_access_token(token: str) -> dict:
    payload = jwt.decode(token, settings.jwt_access_secret, algorithms=[ALGORITHM])
    if payload.get("type") != "access":
        raise jwt.InvalidTokenError("wrong token type")
    return payload


def decode_refresh_token(token: str) -> dict:
    payload = jwt.decode(token, settings.jwt_refresh_secret, algorithms=[ALGORITHM])
    if payload.get("type") != "refresh":
        raise jwt.InvalidTokenError("wrong token type")
    return payload
