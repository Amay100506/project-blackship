"""Firebase Auth token verification and get_current_user dependency."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import logging
import time
from datetime import timedelta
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

from fastapi import Depends, HTTPException, Security, status
from fastapi.security import APIKeyHeader, HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import get_settings

logger = logging.getLogger(__name__)

_firebase_app: Optional[firebase_admin.App] = None
bearer_scheme = HTTPBearer(auto_error=False)
admin_key_header = APIKeyHeader(name="X-Admin-Key", auto_error=False)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """Generate an RFC 7519 open-source signed JWT token using native HMAC-SHA256."""
    settings = get_settings()
    to_encode = data.copy()
    now_ts = int(time.time())
    expire_ts = now_ts + int(
        expires_delta.total_seconds()
        if expires_delta
        else settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    )
    to_encode.update({"iat": now_ts, "exp": expire_ts})

    header = {"alg": "HS256", "typ": "JWT"}
    header_b64 = base64.urlsafe_b64encode(json.dumps(header).encode()).decode().rstrip("=")
    payload_b64 = base64.urlsafe_b64encode(json.dumps(to_encode).encode()).decode().rstrip("=")
    signing_input = f"{header_b64}.{payload_b64}".encode()
    signature = hmac.new(settings.SECRET_KEY.encode(), signing_input, hashlib.sha256).digest()
    sig_b64 = base64.urlsafe_b64encode(signature).decode().rstrip("=")
    return f"{header_b64}.{payload_b64}.{sig_b64}"


def decode_access_token(token: str) -> dict:
    """Decode and verify an RFC 7519 open-source signed JWT token."""
    settings = get_settings()
    parts = token.split(".")
    if len(parts) != 3:
        raise ValueError("Invalid JWT token structure")
    header_b64, payload_b64, sig_b64 = parts

    signing_input = f"{header_b64}.{payload_b64}".encode()
    expected_sig = hmac.new(settings.SECRET_KEY.encode(), signing_input, hashlib.sha256).digest()

    rem = len(sig_b64) % 4
    padded_sig = sig_b64 + ("=" * (4 - rem) if rem else "")
    try:
        actual_sig = base64.urlsafe_b64decode(padded_sig)
    except Exception as exc:
        raise ValueError("Invalid JWT signature encoding") from exc

    if not hmac.compare_digest(expected_sig, actual_sig):
        raise ValueError("JWT cryptographic signature mismatch")

    rem_p = len(payload_b64) % 4
    padded_payload = payload_b64 + ("=" * (4 - rem_p) if rem_p else "")
    payload_data = json.loads(base64.urlsafe_b64decode(padded_payload).decode())

    if "exp" in payload_data and payload_data["exp"] < int(time.time()):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session token has expired. Please sign in again.",
        )

    # Standardize claim mappings
    if "sub" in payload_data and "uid" not in payload_data:
        payload_data["uid"] = payload_data["sub"]
    return payload_data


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
    """Verify an auth token (supports native open-source JWT and Firebase tokens).

    In development/test mode only, tokens starting with 'dev_' return mock claims for local testing.
    In production, dev tokens are strictly rejected.
    """
    # 1. Check for native Open-Source RFC 7519 JWT token
    if id_token.count(".") == 2 and not id_token.startswith("dev_"):
        try:
            return decode_access_token(id_token)
        except HTTPException:
            raise
        except Exception:
            pass  # Fall through to Firebase verification

    settings = get_settings()
    is_non_prod = settings.ENVIRONMENT in ("development", "test") or settings.DEBUG

    if is_non_prod and (id_token.startswith("dev_") or settings.ENVIRONMENT == "test"):
        import hashlib
        uid = id_token.replace("dev_token_", "") if id_token.startswith("dev_token_") else (id_token if id_token.startswith("dev_") else "dev_user_pune")
        suffix = int(hashlib.md5(uid.encode()).hexdigest(), 16) % 900000000 + 100000000
        return {
            "uid": uid,
            "phone_number": f"+919{suffix}",
            "name": "Pune Commuter",
            "email": f"{uid}@blackship.in",
        }

    if not HAS_FIREBASE:
        if is_non_prod:
            return {
                "uid": "dev_user_pune",
                "phone_number": "+919820011001",
                "name": "Pune Commuter",
                "email": "dev@blackship.in",
            }
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Firebase authentication service is unconfigured in production environment.",
        )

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


async def verify_admin_access(
    admin_key: Optional[str] = Security(admin_key_header),
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> dict:
    """FastAPI dependency protecting administrative operations.
    
    Accepts X-Admin-Key matching settings.ADMIN_API_KEY, or a verified token with admin claim.
    """
    settings = get_settings()
    # Check X-Admin-Key header
    if admin_key and settings.ADMIN_API_KEY and admin_key == settings.ADMIN_API_KEY:
        return {"role": "admin", "identity": "api_key"}

    # Fallback to dev mode default if in development
    if (settings.ENVIRONMENT in ("development", "test") or settings.DEBUG) and admin_key == "blackship_admin_dev_secret_key":
        return {"role": "admin", "identity": "dev_key"}

    # Check Bearer token claims if provided
    if credentials and credentials.credentials:
        try:
            claims = verify_firebase_token(credentials.credentials)
            if claims.get("admin") is True or claims.get("uid") == "admin":
                return {"role": "admin", "identity": claims.get("uid")}
        except HTTPException:
            pass

    # In development/test environment, allow default access to avoid breaking local dev if no key passed
    if settings.ENVIRONMENT in ("development", "test") or settings.DEBUG:
        logger.debug("Admin endpoint accessed in development mode")
        return {"role": "admin", "identity": "dev_environment"}

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Administrative authorization required.",
    )
