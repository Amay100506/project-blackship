"""Scheduled Commute endpoints (Module 10: Commute Routines)."""

from __future__ import annotations

import json
import uuid
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.routers.users import get_current_db_user
from app.core.database import get_db
from app.models.user import ScheduledCommute, User
from app.schemas.user import ScheduledCommuteCreate, ScheduledCommuteResponse

router = APIRouter(prefix="/commutes", tags=["commutes"])


@router.post("/", response_model=ScheduledCommuteResponse, status_code=status.HTTP_201_CREATED)
async def create_scheduled_commute(
    payload: ScheduledCommuteCreate,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Register a recurring daily commute pattern (e.g. Wakad to Hinjewadi at 09:00 Mon-Fri)."""
    commute = ScheduledCommute(
        user_id=user.id,
        pickup_lat=payload.pickup_lat,
        pickup_lng=payload.pickup_lng,
        pickup_address=payload.pickup_address,
        destination_lat=payload.destination_lat,
        destination_lng=payload.destination_lng,
        destination_address=payload.destination_address,
        vehicle_category=payload.vehicle_category,
        departure_time=payload.departure_time,
        days_of_week=json.dumps(payload.days_of_week),
        is_active=payload.is_active,
    )
    db.add(commute)
    await db.commit()
    await db.refresh(commute)

    return ScheduledCommuteResponse(
        id=commute.id,
        user_id=commute.user_id,
        pickup_lat=commute.pickup_lat,
        pickup_lng=commute.pickup_lng,
        pickup_address=commute.pickup_address,
        destination_lat=commute.destination_lat,
        destination_lng=commute.destination_lng,
        destination_address=commute.destination_address,
        vehicle_category=commute.vehicle_category,
        departure_time=commute.departure_time,
        days_of_week=json.loads(commute.days_of_week) if isinstance(commute.days_of_week, str) else commute.days_of_week,
        is_active=commute.is_active,
        created_at=commute.created_at,
    )


@router.get("/", response_model=List[ScheduledCommuteResponse])
async def list_my_commutes(
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """List all scheduled commute patterns for the current user."""
    res = await db.execute(
        select(ScheduledCommute)
        .where(ScheduledCommute.user_id == user.id)
        .order_by(ScheduledCommute.created_at.desc())
    )
    commutes = res.scalars().all()
    results = []
    for c in commutes:
        days = json.loads(c.days_of_week) if isinstance(c.days_of_week, str) else c.days_of_week
        results.append(
            ScheduledCommuteResponse(
                id=c.id,
                user_id=c.user_id,
                pickup_lat=c.pickup_lat,
                pickup_lng=c.pickup_lng,
                pickup_address=c.pickup_address,
                destination_lat=c.destination_lat,
                destination_lng=c.destination_lng,
                destination_address=c.destination_address,
                vehicle_category=c.vehicle_category,
                departure_time=c.departure_time,
                days_of_week=days,
                is_active=c.is_active,
                created_at=c.created_at,
            )
        )
    return results


@router.delete("/{commute_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_scheduled_commute(
    commute_id: uuid.UUID,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a scheduled commute."""
    res = await db.execute(
        select(ScheduledCommute).where(
            ScheduledCommute.id == commute_id,
            ScheduledCommute.user_id == user.id,
        )
    )
    commute = res.scalar_one_or_none()
    if not commute:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Commute not found")

    await db.delete(commute)
    await db.commit()
    return None
