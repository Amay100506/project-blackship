"""Ride matching discovery, explainability, reverse commutes, and corridor cluster endpoints."""

from __future__ import annotations

import uuid
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.routers.users import get_current_db_user
from app.core.database import get_db
from app.models.journey import Journey
from app.models.match import RideMatch
from app.models.user import User
from app.schemas.schemas import DiscoverMatchesRequest, MatchResponse
from app.services.matching_service import MatchingService, evaluate_journey_pair

router = APIRouter(prefix="/matches", tags=["matches"])


async def _assert_journey_owner(db: AsyncSession, journey_id: uuid.UUID, user: User) -> Journey:
    journey = await db.scalar(select(Journey).where(Journey.id == journey_id))
    if not journey:
        raise HTTPException(status_code=404, detail="Journey not found")
    if journey.user_id != user.id and not getattr(user, "is_admin", False):
        raise HTTPException(
            status_code=403,
            detail="Forbidden: You are not authorized to query matches for this journey",
        )
    return journey


@router.get("", response_model=List[MatchResponse])
async def list_matches_for_journey(
    journey_id: uuid.UUID = Query(..., description="ID of the journey to find matches for"),
    rank_by: str = Query("savings", description="Ranking criteria: savings, score, or detour"),
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve all ranked matches for a given journey."""
    await _assert_journey_owner(db, journey_id, user)
    matches = await MatchingService.find_matches_for_journey(
        db=db, journey_id=journey_id, persist=True, rank_by=rank_by
    )
    return matches


@router.post("/discover", response_model=List[MatchResponse])
async def discover_matches_realtime(
    payload: DiscoverMatchesRequest,
    rank_by: str = Query("savings", description="Ranking criteria: savings, score, or detour"),
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Ride Radar: Run real-time geospatial matching engine with ranking."""
    await _assert_journey_owner(db, payload.journey_id, user)
    return await MatchingService.find_matches_for_journey(
        db=db, journey_id=payload.journey_id, persist=True, rank_by=rank_by
    )


@router.get("/reverse/{journey_id}")
async def get_reverse_commute_matches(
    journey_id: uuid.UUID,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
) -> List[Dict[str, Any]]:
    """Identify reverse / return-leg commute matches (e.g. Hinjewadi -> Wakad in evening)."""
    await _assert_journey_owner(db, journey_id, user)
    return await MatchingService.find_reverse_matches_for_journey(db=db, journey_id=journey_id)


@router.get("/corridors/clusters")
async def get_active_corridor_clusters(
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Group all active commuter journeys into canonical Pune corridor clusters."""
    return await MatchingService.cluster_active_corridors(db=db)


@router.get("/{match_id}/explain")
async def get_match_explainability(
    match_id: uuid.UUID,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Provide a comprehensive human-readable explainability breakdown for a match."""
    res = await db.execute(select(RideMatch).where(RideMatch.id == match_id))
    match = res.scalar_one_or_none()
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")

    ja = await db.scalar(select(Journey).where(Journey.id == match.journey_a_id))
    jb = await db.scalar(select(Journey).where(Journey.id == match.journey_b_id))
    if not ja or not jb:
        raise HTTPException(status_code=404, detail="Journey pair not found")

    if user.id not in (ja.user_id, jb.user_id) and not getattr(user, "is_admin", False):
        raise HTTPException(
            status_code=403,
            detail="Forbidden: You are not a participant in this match",
        )

    eval_res = evaluate_journey_pair(ja, jb)
    return {
        "match_id": str(match.id),
        "journey_a_id": str(match.journey_a_id),
        "journey_b_id": str(match.journey_b_id),
        "composite_score": match.match_score,
        "explainability": eval_res.explainability,
    }


@router.get("/{match_id}", response_model=MatchResponse)
async def get_match_detail(
    match_id: uuid.UUID,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Fetch breakdown metrics for a specific match."""
    res = await db.execute(select(RideMatch).where(RideMatch.id == match_id))
    match = res.scalar_one_or_none()
    if not match:
        raise HTTPException(status_code=404, detail="Match not found")

    ja = await db.scalar(select(Journey).where(Journey.id == match.journey_a_id))
    jb = await db.scalar(select(Journey).where(Journey.id == match.journey_b_id))
    if ja and jb and user.id not in (ja.user_id, jb.user_id) and not getattr(user, "is_admin", False):
        raise HTTPException(
            status_code=403,
            detail="Forbidden: You are not a participant in this match",
        )

    return match
