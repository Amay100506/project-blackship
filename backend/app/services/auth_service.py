"""Auth service: Firebase token verification, user creation/retrieval."""

from __future__ import annotations

import logging
from typing import Optional, Tuple

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import verify_firebase_token
from app.models.user import User
from app.schemas.user import UserCreate

logger = logging.getLogger(__name__)


async def get_user_by_firebase_uid(db: AsyncSession, uid: str) -> Optional[User]:
    """Return a User row matching the given Firebase UID, or None."""
    result = await db.execute(select(User).where(User.firebase_uid == uid))
    return result.scalar_one_or_none()


async def get_user_by_id(db: AsyncSession, user_id) -> Optional[User]:
    """Return a User row by primary key."""
    result = await db.execute(select(User).where(User.id == user_id))
    return result.scalar_one_or_none()


async def get_or_create_user(
    db: AsyncSession,
    firebase_id_token: str,
    name: str,
    fcm_token: Optional[str] = None,
) -> Tuple[User, bool]:
    """Verify Firebase token, then get or create the platform user.

    Returns:
        (user, is_new_user) tuple.

    Raises:
        HTTPException 401 on bad token (propagated from verify_firebase_token).
    """
    claims = verify_firebase_token(firebase_id_token)
    uid: str = claims["uid"]
    phone: str = claims.get("phone_number", "")
    email: Optional[str] = claims.get("email")

    user = await get_user_by_firebase_uid(db, uid)
    if user is not None:
        # Update FCM token if provided
        if fcm_token and user.fcm_token != fcm_token:
            user.fcm_token = fcm_token
            await db.flush()
        return user, False

    # Create new user
    user = User(
        firebase_uid=uid,
        phone=phone,
        name=name,
        email=email,
        fcm_token=fcm_token,
    )
    db.add(user)
    await db.flush()
    logger.info("Created new user %s (uid=%s)", user.id, uid)
    return user, True


async def deactivate_user(db: AsyncSession, user: User) -> None:
    """Soft-delete a user account."""
    user.is_active = False
    await db.flush()
    logger.info("Deactivated user %s", user.id)
