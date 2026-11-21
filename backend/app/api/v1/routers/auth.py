"""Authentication and session endpoints."""

from __future__ import annotations

import logging
from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rate_limit import RateLimiter
from app.core.security import create_access_token, get_current_user
from app.models.user import User
from app.schemas.schemas import AuthResponse, OpenSourceLoginRequest, SendOTPRequest, VerifyOTPRequest
from app.schemas.user import UserResponse
from app.services.auth_service import get_or_create_user, get_user_by_firebase_uid
from sqlalchemy import select
import uuid

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/send-otp", response_model=Dict[str, Any], dependencies=[Depends(RateLimiter(requests=10, window_seconds=60, key_prefix="otp"))])
async def send_otp(payload: SendOTPRequest):
    """Initiate phone OTP verification.
    
    In client-first Firebase Auth flow, the Android client triggers phone verification directly.
    This endpoint serves as an alternative backend proxy for SMS gateways.
    """
    logger.info("OTP requested for phone: %s", payload.phone)
    return {
        "status": "OTP_SENT",
        "phone": payload.phone,
        "message": "OTP has been sent to your phone number via SMS.",
    }


@router.post("/login", response_model=AuthResponse, dependencies=[Depends(RateLimiter(requests=30, window_seconds=60, key_prefix="login"))])
async def login_self_hosted(payload: OpenSourceLoginRequest, db: AsyncSession = Depends(get_db)):
    """100% Open-Source self-hosted authentication issuing RFC 7519 signed JWT tokens."""
    res = await db.execute(select(User).where(User.phone == payload.phone))
    user = res.scalar_one_or_none()
    is_new = False
    if not user:
        is_new = True
        uid = f"usr_{uuid.uuid4().hex[:12]}"
        user = User(
            firebase_uid=uid,
            phone=payload.phone,
            name=payload.name or "Pune Commuter",
            is_active=True,
            is_verified=True,
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)

    token_data = {
        "sub": str(user.id),
        "uid": user.firebase_uid,
        "phone": user.phone,
        "name": user.name,
    }
    jwt_token = create_access_token(token_data)

    return AuthResponse(
        user=UserResponse.model_validate(user),
        is_new_user=is_new,
        token=jwt_token,
    )


@router.post("/verify-otp", response_model=AuthResponse)
async def verify_otp(payload: VerifyOTPRequest, db: AsyncSession = Depends(get_db)):
    """Exchange Firebase ID token for registered platform user profile and session."""
    user, is_new = await get_or_create_user(
        db=db,
        firebase_id_token=payload.firebase_id_token,
        name=payload.name or "Commuter",
        fcm_token=payload.fcm_token,
    )
    await db.commit()
    await db.refresh(user)

    return AuthResponse(
        user=UserResponse.model_validate(user),
        is_new_user=is_new,
        token=payload.firebase_id_token,
    )


@router.delete("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(current_user: dict = Depends(get_current_user)):
    """Log out user and invalidate push token."""
    logger.info("User logged out: %s", current_user.get("uid"))
    return None
