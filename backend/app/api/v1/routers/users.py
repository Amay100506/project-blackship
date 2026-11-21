"""User profile and settings endpoints."""

from __future__ import annotations

import uuid
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import ScheduledCommute, TrustedContact, User
from app.schemas.user import (
    ScheduledCommuteCreate,
    ScheduledCommuteResponse,
    TrustedContactCreate,
    TrustedContactResponse,
    UserPublicResponse,
    UserResponse,
    UserUpdate,
)
from app.services.auth_service import deactivate_user, get_user_by_firebase_uid, get_user_by_id

router = APIRouter(prefix="/users", tags=["users"])


async def get_current_db_user(
    claims: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> User:
    """Resolve current authenticated User entity."""
    user = await get_user_by_firebase_uid(db, claims["uid"])
    if not user:
        # Auto-create if first time arriving with valid claims
        user = User(
            firebase_uid=claims["uid"],
            phone=claims.get("phone_number", "+910000000000"),
            name=claims.get("name", "Commuter"),
            email=claims.get("email"),
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)
    return user


@router.get("/me", response_model=UserResponse)
async def get_my_profile(user: User = Depends(get_current_db_user)):
    """Retrieve current logged-in user profile."""
    return user


@router.patch("/me", response_model=UserResponse)
async def update_my_profile(
    payload: UserUpdate,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Update profile details (name, gender preference, vehicle, bio, etc.)."""
    update_data = payload.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(user, key, value)
    await db.commit()
    await db.refresh(user)
    return user


@router.get("/{user_id}", response_model=UserPublicResponse)
async def get_user_public_profile(
    user_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
):
    """Retrieve public profile and trust rating of a fellow commuter."""
    user = await get_user_by_id(db, user_id)
    if not user or not user.is_active:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
async def delete_account(
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Soft delete/deactivate user account (India DPDP Act compliance)."""
    await deactivate_user(db, user)
    await db.commit()
    return None


@router.post("/trusted-contacts", response_model=TrustedContactResponse)
async def add_trusted_contact(
    payload: TrustedContactCreate,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Add a trusted contact for emergency trip sharing and SOS."""
    contact = TrustedContact(
        user_id=user.id,
        name=payload.name,
        phone=payload.phone,
        relationship=payload.relationship,
    )
    db.add(contact)
    await db.commit()
    await db.refresh(contact)
    return contact


@router.get("/trusted-contacts", response_model=List[TrustedContactResponse])
async def list_trusted_contacts(
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """List all registered trusted contacts."""
    res = await db.execute(select(TrustedContact).where(TrustedContact.user_id == user.id))
    return list(res.scalars().all())
