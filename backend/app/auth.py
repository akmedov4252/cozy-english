import re
from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, HTTPException, Response
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app import ratelimit, security
from app.config import cookie_secure
from app.db import Db
from app.models import User

router = APIRouter(prefix="/api/auth")

COOKIE = "session"
EMAIL_RE = re.compile(r"[^@\s]+@[^@\s]+\.[^@\s]+")


class Credentials(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(max_length=200)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        value = value.strip().lower()
        if not EMAIL_RE.fullmatch(value):
            raise ValueError("invalid email")
        return value


class Registration(Credentials):
    name: str = Field(max_length=100)
    password: str = Field(min_length=8, max_length=72)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("name is empty")
        return value

    @field_validator("password")
    @classmethod
    def fits_bcrypt(cls, value: str) -> str:
        if len(value.encode()) > 72:
            raise ValueError("password is too long")
        return value


class UserOut(BaseModel):
    name: str
    email: str
    role: str


def start_session(response: Response, user: User) -> UserOut:
    response.set_cookie(
        COOKIE,
        security.create_token(user.id),
        max_age=security.SESSION_DAYS * 24 * 3600,
        httponly=True,
        secure=cookie_secure(),
        samesite="lax",
    )
    return UserOut(name=user.name, email=user.email, role=user.role)


@router.post("/register", status_code=201)
def register(data: Registration, response: Response, db: Db) -> UserOut:
    user = User(name=data.name, email=data.email, password_hash=security.hash_password(data.password), role="student")
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "email_taken") from None
    return start_session(response, user)


@router.post("/login")
def login(data: Credentials, response: Response, db: Db) -> UserOut:
    attempt = ratelimit.take_attempt(data.email)
    if attempt is None:
        raise HTTPException(429, "too_many_attempts")
    user = db.scalar(select(User).where(User.email == data.email))
    password_ok = security.check_password(data.password, user.password_hash if user else security.DUMMY_HASH)
    if not user or not password_ok:
        if attempt >= ratelimit.MAX_ATTEMPTS:
            raise HTTPException(429, "too_many_attempts")
        raise HTTPException(401, "invalid_credentials")
    ratelimit.reset(data.email)
    return start_session(response, user)


@router.post("/logout", status_code=204)
def logout(response: Response) -> None:
    response.delete_cookie(COOKIE, httponly=True, secure=cookie_secure(), samesite="lax")


def get_current_user(db: Db, session: Annotated[str | None, Cookie()] = None) -> User:
    user_id = security.read_token(session) if session else None
    user = db.get(User, user_id) if user_id else None
    if not user:
        raise HTTPException(401, "not_signed_in")
    return user


def require_admin(user: Annotated[User, Depends(get_current_user)]) -> User:
    if user.role != "admin":
        raise HTTPException(403, "forbidden")
    return user


@router.get("/me")
def me(db: Db, session: Annotated[str | None, Cookie()] = None) -> UserOut:
    user_id = security.read_token(session) if session else None
    user = db.get(User, user_id) if user_id else None
    if not user:
        raise HTTPException(401, "not_signed_in")
    return UserOut(name=user.name, email=user.email, role=user.role)
