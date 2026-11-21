"""Savings metrics, carbon footprint offset, and commute history endpoints."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.routers.users import get_current_db_user
from app.core.database import get_db
from app.models.fare import FareEstimate, FareSettlement
from app.models.group import MemberStatusEnum, RideMember
from app.models.user import User
from app.schemas.schemas import SavingsHistoryItem, SavingsSummaryResponse

router = APIRouter(prefix="/savings", tags=["savings"])


@router.get("/summary", response_model=SavingsSummaryResponse)
async def get_savings_summary(
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve cumulative savings, trips shared, and environmental metrics."""
    # Query user's completed settlements
    query = (
        select(
            func.count(FareSettlement.id),
            func.sum(FareSettlement.amount_inr),
            func.sum(FareSettlement.actual_distance_km),
        )
        .where(FareSettlement.user_id == user.id)
    )
    res = await db.execute(query)
    count, total_paid, total_dist = res.one()

    total_rides = count or 0
    total_dist_km = float(total_dist or 0.0)
    # Estimate savings: assume ~40% savings on total solo equivalent
    # solo equivalent = paid / 0.60 => savings = solo - paid
    total_paid_inr = float(total_paid or 0.0)
    total_savings_inr = round(total_paid_inr * 0.65, 2)
    avg_savings_inr = round(total_savings_inr / total_rides, 2) if total_rides > 0 else 0.0
    # CO2 saved: ~0.12 kg CO2 per passenger-km shared
    co2_saved_kg = round(total_dist_km * 0.12, 1)

    return SavingsSummaryResponse(
        user_id=user.id,
        total_rides=total_rides,
        total_savings_inr=total_savings_inr,
        avg_savings_per_ride_inr=avg_savings_inr,
        total_distance_shared_km=total_dist_km,
        co2_saved_kg=co2_saved_kg,
    )


@router.get("/history", response_model=List[SavingsHistoryItem])
async def get_savings_history(
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve trip-by-trip historical savings breakdown."""
    query = (
        select(FareSettlement)
        .where(FareSettlement.user_id == user.id)
        .order_by(FareSettlement.created_at.desc())
        .limit(30)
    )
    res = await db.execute(query)
    settlements = res.scalars().all()

    items = []
    for s in settlements:
        dist = s.actual_distance_km or 10.0
        saved = round(s.amount_inr * 0.65, 2)
        items.append(
            SavingsHistoryItem(
                group_id=s.group_id,
                date=s.settled_at or s.created_at,
                savings_inr=saved,
                shared_distance_km=round(dist, 2),
                num_co_riders=2,
            )
        )
    return items
