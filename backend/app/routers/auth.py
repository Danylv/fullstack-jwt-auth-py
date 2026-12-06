from datetime import datetime, timezone

import jwt
from fastapi import (
    APIRouter, BackgroundTasks, Cookie, Depends, HTTPException, Response, status,
)
from fastapi.responses import RedirectResponse
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..email_service import send_activation_email
from ..models import RefreshToken, User
from ..schemas import AuthResponse, Credentials, LoginData
from ..security import (
    create_access_token, create_refresh_token, decode_refresh_token,
    hash_password, hash_token, verify_password,
)
from ..deps import get_current_user

router = APIRouter(prefix="/api", tags=["auth"])

COOKIE_NAME = "refreshToken"
COOKIE_PATH = "/api"


def _set_refresh_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        max_age=settings.refresh_token_expire_days * 24 * 3600,
        httponly=True,  # not allowed from JS, defense against XSS
        samesite="lax",
        secure=settings.cookie_secure,
        path=COOKIE_PATH,
    )


def _issue_tokens(db: Session, user: User, response: Response) -> AuthResponse:
    access = create_access_token(user)
    refresh, expires_at = create_refresh_token(user)
    db.add(RefreshToken(user_id=user.id, token_hash=hash_token(refresh), expires_at=expires_at))
    db.commit()
    _set_refresh_cookie(response, refresh)
    return AuthResponse(access_token=access, user=user)


@router.post("/registration", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def registration(
    data: Credentials,
    background: BackgroundTasks,
    response: Response,
    db: Session = Depends(get_db),
):
    email = data.email.lower()
    exists = HTTPException(status.HTTP_400_BAD_REQUEST, "A user with this email address already exists")

    if db.scalar(select(User).where(User.email == email)):
        raise exists

    user = User(email=email, password_hash=hash_password(data.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise exists
    db.refresh(user)

    background.add_task(send_activation_email, user.email, user.activation_link)
    return _issue_tokens(db, user, response)


@router.post("/login", response_model=AuthResponse)
def login(data: LoginData, response: Response, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == data.email.lower()))
    if user is None or not verify_password(data.password, user.password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Incorrect email or password")
    return _issue_tokens(db, user, response)


@router.post("/logout")
def logout(
    response: Response,
    refresh_token: str | None = Cookie(default=None, alias=COOKIE_NAME),
    db: Session = Depends(get_db),
):
    if refresh_token:
        row = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == hash_token(refresh_token)))
        if row:
            db.delete(row)
            db.commit()
    response.delete_cookie(COOKIE_NAME, path=COOKIE_PATH)
    return {"detail": "ok"}


@router.get("/refresh", response_model=AuthResponse)
def refresh(
    refresh_token: str | None = Cookie(default=None, alias=COOKIE_NAME),
    db: Session = Depends(get_db),
):
     # Issues a new access token based on the refresh token from the httpOnly cookie
    unauthorized = HTTPException(status.HTTP_401_UNAUTHORIZED, "The user is not logged in")
    if not refresh_token:
        raise unauthorized
    try:
        payload = decode_refresh_token(refresh_token)
    except jwt.PyJWTError:
        raise unauthorized

    row = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == hash_token(refresh_token)))
    if row is None:
        raise unauthorized
    expires_at = row.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise unauthorized

    user = db.get(User, int(payload["sub"]))
    if user is None:
        raise unauthorized

    return AuthResponse(access_token=create_access_token(user), user=user)


@router.get("/activate/{link}")
def activate(link: str, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.activation_link == link))
    if user is None:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid activation link")
    user.is_activated = True
    db.commit()
    return RedirectResponse(settings.client_url)

@router.post("/resend-activation")
def resend_activation(
    background: BackgroundTasks,
    user: User = Depends(get_current_user),
):
    if user.is_activated:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "The account has already been activated")
    background.add_task(send_activation_email, user.email, user.activation_link)
    return {"detail": "ok"}