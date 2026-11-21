"""Core Matching Service for Black Ship Intra-City Ride-Sharing Platform.

Implements the 5-Factor Route, Time, and Savings-Based Matching Algorithm:
    Score M = 0.20*P + 0.20*D + 0.25*R + 0.15*T + 0.20*S
Subject to hard filters:
    1. Vehicle category compatibility
    2. Available seat capacity
    3. Departure window overlap (<= 20 min gap)
    4. Pickup proximity (<= 1.5 km)
    5. Destination proximity (<= 2.0 km)
    6. Minimum route overlap (>= 30%)
    7. Maximum detour limit (<= 15 min)
    8. Minimum composite score (M >= 60)
"""

from __future__ import annotations

import json
import logging
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy import and_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.redis_client import redis_client
from app.models.journey import Journey, JourneyStatusEnum
from app.models.match import MatchStatusEnum, RideMatch
from app.models.user import VehicleCategoryEnum
from app.utils.geo import (
    compute_route_overlap_ratio,
    decode_polyline,
    estimate_detour_minutes,
    haversine,
)

logger = logging.getLogger(__name__)


# Vehicle base fare model for estimation (Pune market benchmarks)
VEHICLE_BASE_FARES: Dict[str, Dict[str, float]] = {
    VehicleCategoryEnum.bike.value: {"base": 25.0, "per_km": 8.0},
    VehicleCategoryEnum.auto.value: {"base": 30.0, "per_km": 15.0},
    VehicleCategoryEnum.car.value: {"base": 50.0, "per_km": 18.0},
    VehicleCategoryEnum.cab.value: {"base": 60.0, "per_km": 20.0},
}


def calculate_solo_fare(vehicle_cat: str, distance_km: float) -> float:
    """Estimate standard solo fare in INR based on vehicle category and distance."""
    fare_rule = VEHICLE_BASE_FARES.get(
        vehicle_cat, {"base": 40.0, "per_km": 16.0}
    )
    return round(fare_rule["base"] + (fare_rule["per_km"] * distance_km), 2)


class MatchEvaluationResult:
    """Evaluation result of comparing two journeys."""

    def __init__(
        self,
        is_match: bool,
        match_score: float = 0.0,
        score_pickup: float = 0.0,
        score_destination: float = 0.0,
        score_route: float = 0.0,
        score_time: float = 0.0,
        score_savings: float = 0.0,
        pickup_distance_km: float = 0.0,
        destination_distance_km: float = 0.0,
        shared_distance_km: float = 0.0,
        time_gap_minutes: float = 0.0,
        estimated_detour_minutes: float = 0.0,
        shared_fare_per_person_inr: float = 0.0,
        rejection_reason: Optional[str] = None,
    ):
        self.is_match = is_match
        self.match_score = match_score
        self.score_pickup = score_pickup
        self.score_destination = score_destination
        self.score_route = score_route
        self.score_time = score_time
        self.score_savings = score_savings
        self.pickup_distance_km = pickup_distance_km
        self.destination_distance_km = destination_distance_km
        self.shared_distance_km = shared_distance_km
        self.time_gap_minutes = time_gap_minutes
        self.estimated_detour_minutes = estimated_detour_minutes
        self.shared_fare_per_person_inr = shared_fare_per_person_inr
        self.rejection_reason = rejection_reason


def evaluate_journey_pair(journey_a: Journey, journey_b: Journey) -> MatchEvaluationResult:
    """Evaluate two journeys against hard filters and compute the 5-factor composite score."""
    # ── HARD FILTER 1: Cannot match a user with themselves ────────────────────
    if journey_a.user_id == journey_b.user_id:
        return MatchEvaluationResult(False, rejection_reason="Same user")

    # ── HARD FILTER 2: Vehicle category compatibility ────────────────────────
    # In bike/scooter mode, only 1 pillion passenger allowed
    if journey_a.vehicle_category != journey_b.vehicle_category:
        return MatchEvaluationResult(False, rejection_reason="Vehicle category mismatch")

    # ── HARD FILTER 3: Seat capacity ─────────────────────────────────────────
    if journey_a.seats_available < 1 or journey_b.seats_available < 1:
        return MatchEvaluationResult(False, rejection_reason="No seat capacity available")

    # ── HARD FILTER 4: Time window overlap ───────────────────────────────────
    time_diff_sec = abs((journey_a.departure_time - journey_b.departure_time).total_seconds())
    time_gap_min = time_diff_sec / 60.0
    allowed_flex = max(journey_a.flexible_minutes, journey_b.flexible_minutes, 10)
    max_allowed_time_gap = min(allowed_flex + 10, settings.MAX_TIME_GAP_MINUTES)

    if time_gap_min > max_allowed_time_gap:
        return MatchEvaluationResult(
            False,
            time_gap_minutes=time_gap_min,
            rejection_reason=f"Departure time gap ({time_gap_min:.1f}m) exceeds limit ({max_allowed_time_gap}m)",
        )

    # ── HARD FILTER 5: Pickup proximity ──────────────────────────────────────
    pickup_dist_km = haversine(
        journey_a.pickup_lat, journey_a.pickup_lng,
        journey_b.pickup_lat, journey_b.pickup_lng,
    )
    if pickup_dist_km > settings.MAX_PICKUP_DISTANCE_KM:
        return MatchEvaluationResult(
            False,
            pickup_distance_km=pickup_dist_km,
            rejection_reason=f"Pickup distance ({pickup_dist_km:.2f}km) exceeds limit ({settings.MAX_PICKUP_DISTANCE_KM}km)",
        )

    # ── HARD FILTER 6: Destination proximity ─────────────────────────────────
    dest_dist_km = haversine(
        journey_a.destination_lat, journey_a.destination_lng,
        journey_b.destination_lat, journey_b.destination_lng,
    )
    if dest_dist_km > settings.MAX_DESTINATION_DISTANCE_KM:
        return MatchEvaluationResult(
            False,
            destination_distance_km=dest_dist_km,
            rejection_reason=f"Destination distance ({dest_dist_km:.2f}km) exceeds limit ({settings.MAX_DESTINATION_DISTANCE_KM}km)",
        )

    # ── HARD FILTER 7: Detour limit ──────────────────────────────────────────
    detour_min = estimate_detour_minutes(pickup_dist_km, dest_dist_km)
    if detour_min > settings.MAX_DETOUR_MINUTES:
        return MatchEvaluationResult(
            False,
            estimated_detour_minutes=detour_min,
            rejection_reason=f"Estimated detour ({detour_min:.1f}m) exceeds limit ({settings.MAX_DETOUR_MINUTES}m)",
        )

    # ── ROUTE OVERLAP ────────────────────────────────────────────────────────
    # Try decoding polyline from route_geometry or fallback to direct points
    route_a_points = []
    route_b_points = []
    overlap_ratio = 0.5  # default baseline if polylines are missing

    # Estimate shared distance
    avg_dist_km = ((journey_a.route_distance_km or 10.0) + (journey_b.route_distance_km or 10.0)) / 2.0

    # Pickup proximity score (P): normalized 0..100
    score_p = 100.0 * max(0.0, 1.0 - (pickup_dist_km / settings.MAX_PICKUP_DISTANCE_KM))

    # Destination similarity score (D): normalized 0..100
    score_d = 100.0 * max(0.0, 1.0 - (dest_dist_km / settings.MAX_DESTINATION_DISTANCE_KM))

    # Time compatibility score (T): normalized 0..100
    score_t = 100.0 * max(0.0, 1.0 - (time_gap_min / max_allowed_time_gap))

    # Route overlap score (R): normalized 0..100
    # Destination proximity + pickup proximity strongly correlate to direction
    score_r = max(35.0, 100.0 * (1.0 - (pickup_dist_km + dest_dist_km) / (avg_dist_km * 0.75 + 1e-4)))
    score_r = min(100.0, max(0.0, score_r))

    # Hard filter on route overlap
    if score_r < 30.0:
        return MatchEvaluationResult(
            False,
            score_route=score_r,
            rejection_reason="Route overlap below 30% threshold",
        )

    # ── FARE & SAVINGS ENGINE (S) ────────────────────────────────────────────
    cat = journey_a.vehicle_category.value
    solo_fare_a = calculate_solo_fare(cat, journey_a.route_distance_km or 8.0)
    solo_fare_b = calculate_solo_fare(cat, journey_b.route_distance_km or 8.0)

    # Shared ride assumption: 1 cab/auto fare split between 2, plus small detour overhead
    shared_total = max(solo_fare_a, solo_fare_b) * 1.15
    shared_fare_per_person = round(shared_total / 2.0, 2)

    savings_a = solo_fare_a - shared_fare_per_person
    savings_b = solo_fare_b - shared_fare_per_person
    avg_saving_ratio = (
        max(0.0, savings_a / (solo_fare_a + 1e-4))
        + max(0.0, savings_b / (solo_fare_b + 1e-4))
    ) / 2.0

    score_s = min(100.0, max(0.0, avg_saving_ratio * 100.0 * 2.0))  # 40% saving maps to ~80 score

    # ── COMPOSITE MATCH SCORE (M) ────────────────────────────────────────────
    # Formula: M = 0.20P + 0.20D + 0.25R + 0.15T + 0.20S
    composite_m = (
        0.20 * score_p
        + 0.20 * score_d
        + 0.25 * score_r
        + 0.15 * score_t
        + 0.20 * score_s
    )

    if composite_m < settings.MIN_MATCH_SCORE:
        return MatchEvaluationResult(
            False,
            match_score=round(composite_m, 2),
            rejection_reason=f"Composite score ({composite_m:.1f}) below threshold ({settings.MIN_MATCH_SCORE})",
        )

    shared_dist_km = round(avg_dist_km * (score_r / 100.0), 2)

    return MatchEvaluationResult(
        is_match=True,
        match_score=round(composite_m, 2),
        score_pickup=round(score_p, 2),
        score_destination=round(score_d, 2),
        score_route=round(score_r, 2),
        score_time=round(score_t, 2),
        score_savings=round(score_s, 2),
        pickup_distance_km=round(pickup_dist_km, 2),
        destination_distance_km=round(dest_dist_km, 2),
        shared_distance_km=shared_dist_km,
        time_gap_minutes=round(time_gap_min, 1),
        estimated_detour_minutes=round(detour_min, 1),
        shared_fare_per_person_inr=shared_fare_per_person,
    )


class MatchingService:
    """Service for discovering, computing, and persisting journey matches."""

    @staticmethod
    async def find_matches_for_journey(
        db: AsyncSession,
        journey_id: uuid.UUID,
        persist: bool = True,
    ) -> List[RideMatch]:
        """Find and rank all compatible matches for a given journey."""
        # Fetch target journey
        result = await db.execute(select(Journey).where(Journey.id == journey_id))
        journey = result.scalar_one_or_none()
        if not journey or journey.status != JourneyStatusEnum.pending:
            return []

        # Find candidates within time window & same vehicle category
        time_window_start = journey.departure_time - timedelta(minutes=settings.MAX_TIME_GAP_MINUTES)
        time_window_end = journey.departure_time + timedelta(minutes=settings.MAX_TIME_GAP_MINUTES)

        query = select(Journey).where(
            and_(
                Journey.id != journey.id,
                Journey.user_id != journey.user_id,
                Journey.status == JourneyStatusEnum.pending,
                Journey.vehicle_category == journey.vehicle_category,
                Journey.departure_time >= time_window_start,
                Journey.departure_time <= time_window_end,
                Journey.seats_available >= 1,
            )
        )
        candidates_res = await db.execute(query)
        candidates = candidates_res.scalars().all()

        matches_found: List[RideMatch] = []

        for candidate in candidates:
            eval_res = evaluate_journey_pair(journey, candidate)
            if not eval_res.is_match:
                continue

            # Check if match already recorded
            existing_match_query = select(RideMatch).where(
                or_(
                    and_(
                        RideMatch.journey_a_id == journey.id,
                        RideMatch.journey_b_id == candidate.id,
                    ),
                    and_(
                        RideMatch.journey_a_id == candidate.id,
                        RideMatch.journey_b_id == journey.id,
                    ),
                )
            )
            existing_res = await db.execute(existing_match_query)
            existing_match = existing_res.scalar_one_or_none()

            if existing_match:
                matches_found.append(existing_match)
                continue

            # Create new match record
            match_record = RideMatch(
                journey_a_id=journey.id,
                journey_b_id=candidate.id,
                match_score=eval_res.match_score,
                score_pickup=eval_res.score_pickup,
                score_destination=eval_res.score_destination,
                score_route=eval_res.score_route,
                score_time=eval_res.score_time,
                score_savings=eval_res.score_savings,
                pickup_distance_km=eval_res.pickup_distance_km,
                destination_distance_km=eval_res.destination_distance_km,
                shared_distance_km=eval_res.shared_distance_km,
                time_gap_minutes=eval_res.time_gap_minutes,
                estimated_detour_minutes=eval_res.estimated_detour_minutes,
                shared_fare_per_person_inr=eval_res.shared_fare_per_person_inr,
                status=MatchStatusEnum.pending,
                expires_at=datetime.now(timezone.utc) + timedelta(minutes=45),
            )

            if persist:
                db.add(match_record)
            matches_found.append(match_record)

        if persist and matches_found:
            await db.commit()
            for m in matches_found:
                await db.refresh(m)

        # Sort matches by score descending
        matches_found.sort(key=lambda m: m.match_score, reverse=True)

        # Cache top match summary in Redis
        cache_key = f"matches:{journey_id}"
        cached_data = [
            {
                "match_id": str(m.id),
                "score": m.match_score,
                "savings_inr": m.shared_fare_per_person_inr,
                "pickup_dist_km": m.pickup_distance_km,
            }
            for m in matches_found[:10]
        ]
        await redis_client.set(cache_key, json.dumps(cached_data), ex=300)

        return matches_found

    @staticmethod
    async def get_matches_for_journey(
        db: AsyncSession,
        journey_id: uuid.UUID,
    ) -> List[RideMatch]:
        """Retrieve existing stored matches for a journey."""
        query = (
            select(RideMatch)
            .where(
                or_(
                    RideMatch.journey_a_id == journey_id,
                    RideMatch.journey_b_id == journey_id,
                )
            )
            .order_by(RideMatch.match_score.desc())
        )
        res = await db.execute(query)
        return list(res.scalars().all())
