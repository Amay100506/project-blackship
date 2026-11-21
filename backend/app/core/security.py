"""Firebase Auth token verification and get_current_user dependency."""

from __future__ import annotations

import logging
from typing import Optional

try:
    import firebase_admin
    from firebase_admin import auth as firebase_auth, credentials
    HAS_FIREBASE = True
except ImportError:
    HAS_FIREBASE = False
    firebase_admin = None  # type: ignore
    firebase_auth = None  # type: ignore
    credentials = None  # type: ignore

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import get_settings

logger = logging.getLogger(__name__)

_firebase_app: Optional[firebase_admin.App] = None
bearer_scheme = HTTPBearer(auto_error=False)


def init_firebase() -> None:
    """Initialise Firebase Admin SDK (idempotent)."""
    global _firebase_app
    if _firebase_app is not None or not HAS_FIREBASE:
        return
    settings = get_settings()
    try:
        if settings.FIREBASE_CREDENTIALS_PATH:
            cred = credentials.Certificate(settings.FIREBASE_CREDENTIALS_PATH)
        else:
            cred = credentials.ApplicationDefault()
        _firebase_app = firebase_admin.initialize_app(
            cred,
            {"projectId": settings.FIREBASE_PROJECT_ID},
        )
        logger.info("Firebase Admin SDK initialised (project=%s)", settings.FIREBASE_PROJECT_ID)
    except Exception as exc:
        logger.warning("Firebase Admin initialization skipped or failed: %s (dev mode active)", exc)


def verify_firebase_token(id_token: str) -> dict:
    """Verify a Firebase ID token and return the decoded claims dict.

    In development mode or if token starts with 'dev_', returns mock claims for local testing.
    """
    settings = get_settings()
    if id_token.startswith("dev_") or settings.ENVIRONMENT == "development":
        import hashlib
        uid = id_token.replace("dev_token_", "") if id_token.startswith("dev_token_") else (id_token if id_token.startswith("dev_") else "dev_user_pune")
        suffix = int(hashlib.md5(uid.encode()).hexdigest(), 16) % 900000000 + 100000000
        return {
            "uid": uid,
            "phone_number": f"+919{suffix}",
            "name": "Pune Commuter",
            "email": f"{uid}@blackship.in",
        }

    try:
        decoded = firebase_auth.verify_id_token(id_token, check_revoked=True)
        return decoded
    except firebase_auth.RevokedIdTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has been revoked. Please sign in again.",
        )
    except firebase_auth.ExpiredIdTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired. Please sign in again.",
        )
    except firebase_auth.InvalidIdTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid token: {exc}",
        )
    except Exception as exc:
        logger.exception("Unexpected Firebase token verification error")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials.",
        ) from exc


async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> dict:
    """FastAPI dependency — returns decoded Firebase token claims for the caller.

    Raises HTTPException 401 if the token is missing or invalid.
    """
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token missing.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return verify_firebase_token(credentials.credentials)


async def get_optional_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> Optional[dict]:
    """Like get_current_user but returns None instead of raising for public routes."""
    if credentials is None or not credentials.credentials:
        return None
    try:
        return verify_firebase_token(credentials.credentials)
    except HTTPException:
        return None
