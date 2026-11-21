"""Ride matching discovery and match detail endpoints."""

from __future__ import annotations

import uuid
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.routers.users import get_current_db_user
from app.core.database import get_db
from app.models.match import RideMatch
from app.models.user import User
from app.schemas.schemas import DiscoverMatchesRequest, MatchResponse
from app.services.matching_service import MatchingService

router = APIRouter(prefix="/matches", tags=["matches"])


@router.get("", response_model=List[MatchResponse])
async def list_matches_for_journey(
    journey_id: uuid.UUID = Query(..., description="ID of the journey to find matches for"),
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve all ranked matches for a given journey."""
    matches = await MatchingService.get_matches_for_journey(db=db, journey_id=journey_id)
    if not matches:
        # Trigger on-demand computation if not yet generated
        matches = await MatchingService.find_matches_for_journey(db=db, journey_id=journey_id, persist=True)
    return matches


@router.post("/discover", response_model=List[MatchResponse])
async def discover_matches_realtime(
    payload: DiscoverMatchesRequest,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Ride Radar: Run real-time matching engine against newly active routes."""
    return await MatchingService.find_matches_for_journey(db=db, journey_id=payload.journey_id, persist=True)


@router.get("/{match_id}", response_model=MatchResponse)
async def get_match_detail(
    match_id: uuid.UUID,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Fetch breakdown and metrics for a specific match."""
    res = await db.execute(select(RideMatch).where(RideMatch.id == match_id))
    match = res.scalar_one_or_none()
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")
    return match
