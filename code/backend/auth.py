"""
Production-grade authentication utilities for RecoverCare.

Provides:
- bcrypt password hashing (via passlib)
- JWT token creation / verification (via python-jose)
- In-process user store backed by a JSON file (swap for a DB in production)

Environment variables
---------------------
SECRET_KEY   : HMAC-SHA256 signing secret (required in production, has a dev default)
ACCESS_TOKEN_EXPIRE_MINUTES : token TTL in minutes (default: 480 = 8 hours)
"""

from __future__ import annotations

import json
import os
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import bcrypt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from pydantic import BaseModel, EmailStr, Field

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------

SECRET_KEY: str = os.environ.get(
    "SECRET_KEY",
    "CHANGE_THIS_IN_PRODUCTION_a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6",  # dev-only default
)
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.environ.get("ACCESS_TOKEN_EXPIRE_MINUTES", 480))

ROOT = Path(__file__).resolve().parent
USERS_FILE = ROOT / "users.json"

def hash_password(plain: str) -> str:
    # Truncate to 72 bytes per bcrypt standard limit
    pw_bytes = plain.encode("utf-8")[:72]
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(pw_bytes, salt).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        pw_bytes = plain.encode("utf-8")[:72]
        return bcrypt.checkpw(pw_bytes, hashed.encode("utf-8"))
    except Exception:
        return False


# ---------------------------------------------------------------------------
# User store (JSON file — replace with SQLAlchemy/asyncpg in production)
# ---------------------------------------------------------------------------


class UserRecord(BaseModel):
    id: str
    role: str  # "professional" | "patient"
    name: str
    email: str
    title: str = ""  # doctor specialty / patient identifier
    surgery_type: str = ""  # e.g. "Appendectomy", "CABG", "C-Section", "Knee Replacement", "All"
    is_admin: bool = False
    password_hash: str
    created_at: str


class PublicUser(BaseModel):
    id: str
    role: str
    name: str
    email: str
    title: str = ""
    surgery_type: str = ""
    is_admin: bool = False
    created_at: str


def _read_users() -> list[dict[str, Any]]:
    if not USERS_FILE.exists():
        return []
    with open(USERS_FILE, encoding="utf-8") as f:
        return json.load(f)


def _write_users(users: list[dict[str, Any]]) -> None:
    with open(USERS_FILE, "w", encoding="utf-8") as f:
        json.dump(users, f, indent=2)


def create_user(
    role: str,
    name: str,
    email: str,
    password: str,
    title: str = "",
    surgery_type: str = "",
    is_admin: bool = False,
) -> PublicUser:
    """Create a new user. Raises ValueError if email already taken."""
    users = _read_users()
    email_lower = email.strip().lower()
    if any(u["email"] == email_lower for u in users):
        raise ValueError("An account with this email already exists.")

    record = UserRecord(
        id=f"{role}_{uuid.uuid4().hex[:12]}",
        role=role,
        name=name.strip(),
        email=email_lower,
        title=title.strip(),
        surgery_type=surgery_type.strip(),
        is_admin=is_admin,
        password_hash=hash_password(password),
        created_at=datetime.now(timezone.utc).isoformat(),
    )
    users.append(record.model_dump())
    _write_users(users)
    return _to_public(record.model_dump())


def authenticate_user(email: str, password: str, role: str) -> PublicUser:
    """Validate credentials and role. Raises ValueError on failure."""
    users = _read_users()
    email_lower = email.strip().lower()
    user = next((u for u in users if u["email"] == email_lower), None)

    if user is None or not verify_password(password, user["password_hash"]):
        raise ValueError("Incorrect email or password.")
    if user["role"] != role:
        raise ValueError(
            f"This email is registered as a {user['role']}. "
            "Switch tabs to sign in with the correct account type."
        )
    return _to_public(user)


def get_user_by_id(user_id: str) -> PublicUser | None:
    users = _read_users()
    user = next((u for u in users if u["id"] == user_id), None)
    return _to_public(user) if user else None


def _to_public(user: dict[str, Any]) -> PublicUser:
    return PublicUser(
        id=user["id"],
        role=user["role"],
        name=user["name"],
        email=user["email"],
        title=user.get("title", ""),
        surgery_type=user.get("surgery_type", ""),
        is_admin=user.get("is_admin", False),
        created_at=user["created_at"],
    )


# ---------------------------------------------------------------------------
# JWT tokens
# ---------------------------------------------------------------------------


def create_access_token(user: PublicUser) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = {
        "sub": user.id,
        "role": user.role,
        "surgery_type": user.surgery_type,
        "is_admin": user.is_admin,
        "exp": expire,
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def decode_access_token(token: str) -> dict[str, Any]:
    """Decode and verify a JWT. Raises JWTError on failure."""
    return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])


# ---------------------------------------------------------------------------
# FastAPI dependency — current user from Bearer token
# ---------------------------------------------------------------------------

_bearer = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
) -> PublicUser:
    """Dependency that extracts and validates the Bearer JWT from the request."""
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        payload = decode_access_token(credentials.credentials)
        user_id: str = payload["sub"]
    except (JWTError, KeyError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    user = get_user_by_id(user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found.")
    return user


# ---------------------------------------------------------------------------
# Request / response schemas for auth endpoints
# ---------------------------------------------------------------------------


class RegisterRequest(BaseModel):
    role: str = Field(..., pattern="^(professional|patient)$")
    name: str = Field(..., min_length=2)
    email: str = Field(..., min_length=3)
    password: str = Field(..., min_length=8)
    title: str = ""
    surgery_type: str = ""
    is_admin: bool = False


class LoginRequest(BaseModel):
    role: str = Field(..., pattern="^(professional|patient)$")
    email: str = Field(..., min_length=3)
    password: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: PublicUser
