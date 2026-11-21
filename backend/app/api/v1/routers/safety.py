"""Safety, ratings, incident reports, blocking, and SOS endpoints."""

from __future__ import annotations

import uuid
from typing import Any, Dict

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.routers.users import get_current_db_user
from app.core.database import get_db
from app.models.user import User
from app.schemas.schemas import (
    RatingCreate,
    RatingResponse,
    ReportCreate,
    ReportResponse,
    SOSRequest,
)
from app.services.safety_service import SafetyService

router = APIRouter(prefix="/safety", tags=["safety"])


@router.post("/ratings", response_model=RatingResponse, status_code=status.HTTP_201_CREATED)
async def submit_commuter_rating(
    payload: RatingCreate,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Rate a co-passenger after completed journey."""
    return await SafetyService.submit_rating(
        db=db,
        rater_id=user.id,
        group_id=payload.group_id,
        ratee_id=payload.ratee_id,
        score=payload.score,
        comment=payload.comment,
    )


@router.post("/reports", response_model=ReportResponse, status_code=status.HTTP_201_CREATED)
async def submit_safety_report(
    payload: ReportCreate,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Report unsafe behaviour, harassment, or no-show."""
    return await SafetyService.submit_report(
        db=db,
        reporter_id=user.id,
        reported_user_id=payload.reported_user_id,
        reason=payload.reason,
        description=payload.description,
        group_id=payload.group_id,
    )


@router.post("/blocks/{blocked_user_id}", status_code=status.HTTP_201_CREATED)
async def block_commuter(
    blocked_user_id: uuid.UUID,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Block a commuter to prevent future matches."""
    await SafetyService.block_user(db=db, blocker_id=user.id, blocked_id=blocked_user_id)
    return {"status": "BLOCKED", "blocked_user_id": str(blocked_user_id)}


@router.delete("/blocks/{blocked_user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def unblock_commuter(
    blocked_user_id: uuid.UUID,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Unblock a commuter."""
    await SafetyService.unblock_user(db=db, blocker_id=user.id, blocked_id=blocked_user_id)
    return None


@router.post("/sos")
async def trigger_emergency_sos(
    payload: SOSRequest,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Trigger SOS emergency signal during an active journey."""
    return await SafetyService.trigger_sos(
        db=db,
        user_id=user.id,
        group_id=payload.group_id or uuid.uuid4(),
        lat=payload.lat or 18.5204,
        lng=payload.lng or 73.8567,
    )
