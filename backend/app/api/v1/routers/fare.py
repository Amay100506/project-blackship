"""Smart Fare Engine endpoints for cost estimation, distance split, and settlements."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.routers.users import get_current_db_user
from app.core.database import get_db
from app.models.user import User
from app.schemas.schemas import (
    FareBreakdownResponse,
    FareEstimateResponse,
    FareSettlementCreate,
    FareSettlementResponse,
)
from app.services.fare_service import FareService

router = APIRouter(prefix="/fare", tags=["fare"])


@router.get("/{group_id}/estimate", response_model=FareEstimateResponse)
async def get_fare_estimate(
    group_id: uuid.UUID,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve or compute the estimated fare and savings per person."""
    return await FareService.calculate_or_get_estimate(db=db, group_id=group_id)


@router.get("/{group_id}/breakdown", response_model=FareBreakdownResponse)
async def get_fare_breakdown(
    group_id: uuid.UUID,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Get transparent itemized breakdown of costs, detours, and distance contributions."""
    return await FareService.get_breakdown(db=db, group_id=group_id)


@router.post("/{group_id}/settle", response_model=FareSettlementResponse)
async def record_fare_settlement(
    group_id: uuid.UUID,
    payload: FareSettlementCreate,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Record voluntary post-trip cost reconciliation."""
    return await FareService.settle_fare(
        db=db,
        group_id=group_id,
        user_id=user.id,
        actual_distance_km=payload.actual_distance_km,
        payment_method=payload.payment_method or "cash/upi",
    )
