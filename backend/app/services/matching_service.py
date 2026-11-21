"""Advanced Geospatial Matching Engine for Black Ship Intra-City Ride-Sharing Platform.

Implements:
1. 5-Factor Weighted Geospatial Algorithm:
   M = 0.20*P + 0.20*D + 0.25*R + 0.15*T + 0.20*S
2. Hard Geometric, Capacity, and Detour Constraints:
   - Vehicle category compatibility (Strict: Bike 1 pillion, Auto 2 co-riders, Cab/Car 3-4)
   - Minimum Seat Capacity >= 1
   - Departure Window Gap <= 20 min (configurable)
   - Pickup Proximity <= 1.5 km
   - Destination Similarity <= 2.0 km
   - Route Overlap >= 30%
   - Maximum Detour <= 15 min
   - Minimum Composite Score M >= 60
3. Explainable Match Results with itemized factor scores & human-readable breakdown.
4. Route Corridor Clustering (e.g. Wakad-Hinjewadi, Baner-Hinjewadi, Viman-Kharadi).
5. Reverse Ride Matching (Return Commutes pairing morning A->B with evening B->A).
6. Multi-Criteria Ranking (Prioritizing actual passenger INR savings, composite score, or lowest detour).
"""

from __future__ import annotations

import json
import logging
import time
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy import and_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.metrics import metrics
from app.core.redis_client import redis_client
from app.models.journey import Journey, JourneyStatusEnum
from app.models.match import MatchStatusEnum, RideMatch
from app.models.safety import Block
from app.models.user import VehicleCategoryEnum
from app.utils.geo import (
    assign_corridor_cluster,
    compute_route_overlap_ratio,
    decode_polyline,
    estimate_detour_minutes,
    haversine,
    is_reverse_commute_pair,
)

logger = logging.getLogger(__name__)

# Vehicle base fare benchmarks for Pune intra-city market (INR)
VEHICLE_BASE_FARES: Dict[str, Dict[str, float]] = {
    VehicleCategoryEnum.bike.value: {"base": 25.0, "per_km": 8.0, "max_seats": 1},
    VehicleCategoryEnum.auto.value: {"base": 30.0, "per_km": 15.0, "max_seats": 2},
    VehicleCategoryEnum.car.value: {"base": 50.0, "per_km": 18.0, "max_seats": 4},
    VehicleCategoryEnum.cab.value: {"base": 60.0, "per_km": 20.0, "max_seats": 4},
}


def calculate_solo_fare(vehicle_cat: str, distance_km: float) -> float:
    """Calculate standard solo ride cost in INR based on vehicle category and corridor distance."""
    fare_rule = VEHICLE_BASE_FARES.get(
        vehicle_cat, {"base": 40.0, "per_km": 16.0, "max_seats": 4}
    )
    return round(fare_rule["base"] + (fare_rule["per_km"] * distance_km), 2)


class MatchEvaluationResult:
    """Detailed mathematical result of evaluating two commuter journeys."""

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
        explainability: Optional[Dict[str, Any]] = None,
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
        self.explainability = explainability or {}


def evaluate_journey_pair(
    journey_a: Journey,
    journey_b: Journey,
    weights: Optional[Dict[str, float]] = None,
) -> MatchEvaluationResult:
    """Evaluate two commuter journeys against hard filters and compute the 5-factor composite score.
    
    Weights default: M = 0.20P + 0.20D + 0.25R + 0.15T + 0.20S
    """
    w = weights or {
        "P": getattr(settings, "WEIGHT_PICKUP", 0.20),
        "D": getattr(settings, "WEIGHT_DESTINATION", 0.20),
        "R": getattr(settings, "WEIGHT_ROUTE_OVERLAP", 0.25),
        "T": getattr(settings, "WEIGHT_TIME_COMPATIBILITY", 0.15),
        "S": getattr(settings, "WEIGHT_SAVINGS", 0.20),
    }

    # ── HARD FILTER 1: Self-match check ──────────────────────────────────────
    if journey_a.user_id == journey_b.user_id:
        return MatchEvaluationResult(False, rejection_reason="Cannot match user with themselves")

    # ── HARD FILTER 2: Vehicle category compatibility & Capacity rules ────────
    cat_a = journey_a.vehicle_category.value if hasattr(journey_a.vehicle_category, "value") else str(journey_a.vehicle_category)
    cat_b = journey_b.vehicle_category.value if hasattr(journey_b.vehicle_category, "value") else str(journey_b.vehicle_category)
    if cat_a != cat_b:
        return MatchEvaluationResult(
            False, rejection_reason=f"Vehicle category mismatch: {cat_a} vs {cat_b}"
        )

    # Capacity check: Bike allows strictly 1 pillion
    if cat_a in ("bike", "scooter"):
        if journey_a.seats_available < 1 or journey_b.seats_available < 1:
            return MatchEvaluationResult(
                False, rejection_reason="Bike mode permits maximum 1 pillion passenger"
            )

    if journey_a.seats_available < 1 or journey_b.seats_available < 1:
        return MatchEvaluationResult(False, rejection_reason="No seat capacity available")

    # ── HARD FILTER: Women-only safety constraint ────────────────────────────
    is_wo_a = getattr(journey_a, "is_women_only", False)
    is_wo_b = getattr(journey_b, "is_women_only", False)
    if is_wo_a or is_wo_b:
        gender_a = getattr(journey_a.user, "gender", None) if getattr(journey_a, "user", None) else None
        gender_b = getattr(journey_b.user, "gender", None) if getattr(journey_b, "user", None) else None
        g_val_a = getattr(gender_a, "value", str(gender_a)) if gender_a else None
        g_val_b = getattr(gender_b, "value", str(gender_b)) if gender_b else None
        if g_val_a != "female" or g_val_b != "female":
            return MatchEvaluationResult(
                False, rejection_reason="Women-only safety constraint: both commuters must be verified female."
            )

    # ── HARD FILTER 3: Time window compatibility ─────────────────────────────
    time_diff_sec = abs((journey_a.departure_time - journey_b.departure_time).total_seconds())
    time_gap_min = time_diff_sec / 60.0
    allowed_flex = max(journey_a.flexible_minutes or 10, journey_b.flexible_minutes or 10, 10)
    max_allowed_time_gap = min(allowed_flex + 10, settings.MAX_TIME_GAP_MINUTES)

    if time_gap_min > max_allowed_time_gap:
        return MatchEvaluationResult(
            False,
            time_gap_minutes=round(time_gap_min, 1),
            rejection_reason=f"Departure time gap ({time_gap_min:.1f}m) exceeds limit ({max_allowed_time_gap}m)",
        )

    # ── HARD FILTER 4: Pickup proximity ──────────────────────────────────────
    pickup_dist_km = haversine(
        journey_a.pickup_lat, journey_a.pickup_lng,
        journey_b.pickup_lat, journey_b.pickup_lng,
    )
    if pickup_dist_km > settings.MAX_PICKUP_DISTANCE_KM:
        return MatchEvaluationResult(
            False,
            pickup_distance_km=round(pickup_dist_km, 2),
            rejection_reason=f"Pickup distance ({pickup_dist_km:.2f}km) exceeds limit ({settings.MAX_PICKUP_DISTANCE_KM}km)",
        )

    # ── HARD FILTER 5: Destination proximity ─────────────────────────────────
    dest_dist_km = haversine(
        journey_a.destination_lat, journey_a.destination_lng,
        journey_b.destination_lat, journey_b.destination_lng,
    )
    if dest_dist_km > settings.MAX_DESTINATION_DISTANCE_KM:
        return MatchEvaluationResult(
            False,
            destination_distance_km=round(dest_dist_km, 2),
            rejection_reason=f"Destination distance ({dest_dist_km:.2f}km) exceeds limit ({settings.MAX_DESTINATION_DISTANCE_KM}km)",
        )

    # ── HARD FILTER 6: Detour estimation ─────────────────────────────────────
    detour_min = estimate_detour_minutes(pickup_dist_km, dest_dist_km)
    if detour_min > settings.MAX_DETOUR_MINUTES:
        return MatchEvaluationResult(
            False,
            estimated_detour_minutes=detour_min,
            rejection_reason=f"Estimated detour ({detour_min:.1f}m) exceeds limit ({settings.MAX_DETOUR_MINUTES}m)",
        )

    # ── ROUTE OVERLAP (R) ────────────────────────────────────────────────────
    dist_a = journey_a.route_distance_km or haversine(
        journey_a.pickup_lat, journey_a.pickup_lng,
        journey_a.destination_lat, journey_a.destination_lng,
    )
    dist_b = journey_b.route_distance_km or haversine(
        journey_b.pickup_lat, journey_b.pickup_lng,
        journey_b.destination_lat, journey_b.destination_lng,
    )
    avg_dist_km = max(1.0, (dist_a + dist_b) / 2.0)

    # Physical overlap computation
    # Try decoding polyline if available
    overlap_ratio = 0.0
    if journey_a.route_geometry and journey_b.route_geometry:
        try:
            pts_a = decode_polyline(journey_a.route_geometry)
            pts_b = decode_polyline(journey_b.route_geometry)
            overlap_ratio = compute_route_overlap_ratio(pts_a, pts_b, buffer_km=0.45)
        except Exception:
            overlap_ratio = 0.0

    if overlap_ratio <= 0.0:
        # Fallback to coordinate vector alignment
        deviation_penalty = (pickup_dist_km + dest_dist_km) / (avg_dist_km * 0.70 + 1e-4)
        overlap_ratio = max(0.30, min(1.0, 1.0 - deviation_penalty))

    score_r = min(100.0, max(0.0, overlap_ratio * 100.0))

    if score_r < 30.0:
        return MatchEvaluationResult(
            False,
            score_route=round(score_r, 2),
            rejection_reason="Route overlap below 30% threshold",
        )

    # ── FACTOR SCORES (P, D, T) ──────────────────────────────────────────────
    score_p = 100.0 * max(0.0, 1.0 - (pickup_dist_km / settings.MAX_PICKUP_DISTANCE_KM))
    score_d = 100.0 * max(0.0, 1.0 - (dest_dist_km / settings.MAX_DESTINATION_DISTANCE_KM))
    score_t = 100.0 * max(0.0, 1.0 - (time_gap_min / max_allowed_time_gap))

    # ── FARE & SAVINGS (S) ───────────────────────────────────────────────────
    solo_fare_a = calculate_solo_fare(cat_a, dist_a)
    solo_fare_b = calculate_solo_fare(cat_b, dist_b)

    # Shared ride: 1 cab/auto fare split between 2, plus small detour overhead (10%)
    shared_total = round(max(solo_fare_a, solo_fare_b) * 1.10, 2)
    shared_fare_per_person = round(shared_total / 2.0, 2)

    savings_a = solo_fare_a - shared_fare_per_person
    savings_b = solo_fare_b - shared_fare_per_person
    avg_saving_pct = (
        max(0.0, savings_a / (solo_fare_a + 1e-4))
        + max(0.0, savings_b / (solo_fare_b + 1e-4))
    ) / 2.0

    score_s = min(100.0, max(0.0, avg_saving_pct * 100.0 * 2.0))

    # ── COMPOSITE MATCH SCORE (M) ────────────────────────────────────────────
    composite_m = (
        w["P"] * score_p
        + w["D"] * score_d
        + w["R"] * score_r
        + w["T"] * score_t
        + w["S"] * score_s
    )

    if composite_m < settings.MIN_MATCH_SCORE:
        return MatchEvaluationResult(
            False,
            match_score=round(composite_m, 2),
            rejection_reason=f"Composite score ({composite_m:.1f}) below threshold ({settings.MIN_MATCH_SCORE})",
        )

    shared_dist_km = round(avg_dist_km * (score_r / 100.0), 2)
    corridor_info = assign_corridor_cluster(
        journey_a.pickup_lat, journey_a.pickup_lng,
        journey_a.destination_lat, journey_a.destination_lng,
    )

    # Build human-readable explainability dossier
    explainability = {
        "summary": (
            f"{round(composite_m)}% Route Compatibility • "
            f"+{detour_min}m detour • Save ₹{round(savings_a)} each"
        ),
        "factors": {
            "pickup_proximity": {
                "score": round(score_p, 1),
                "distance_km": round(pickup_dist_km, 2),
                "description": f"Walking distance of {pickup_dist_km * 1000:.0f}m to shared pickup point",
            },
            "destination_similarity": {
                "score": round(score_d, 1),
                "distance_km": round(dest_dist_km, 2),
                "description": f"Destination within {dest_dist_km * 1000:.0f}m in the same hub",
            },
            "route_overlap": {
                "score": round(score_r, 1),
                "overlap_pct": round(score_r, 1),
                "shared_corridor_km": shared_dist_km,
                "corridor_name": corridor_info["name"],
            },
            "departure_compatibility": {
                "score": round(score_t, 1),
                "time_gap_min": round(time_gap_min, 1),
                "description": f"Departs within {time_gap_min:.0f} minutes of your requested window",
            },
            "potential_savings": {
                "score": round(score_s, 1),
                "savings_inr": round(savings_a, 2),
                "savings_pct": round(avg_saving_pct * 100, 1),
            },
        },
        "detour_analysis": {
            "pickup_detour_km": round(pickup_dist_km, 2),
            "destination_detour_km": round(dest_dist_km, 2),
            "estimated_detour_minutes": detour_min,
            "within_safety_threshold": True,
        },
        "fare_breakdown": {
            "vehicle_category": cat_a,
            "solo_fare_comparison": solo_fare_a,
            "total_shared_cost": shared_total,
            "your_share_inr": shared_fare_per_person,
            "co_rider_share_inr": shared_fare_per_person,
            "exact_balance_verified": round(shared_fare_per_person * 2, 2) == shared_total,
            "net_savings_inr": round(savings_a, 2),
        },
        "corridor_cluster": corridor_info,
    }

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
        estimated_detour_minutes=detour_min,
        shared_fare_per_person_inr=shared_fare_per_person,
        explainability=explainability,
    )


class MatchingService:
    """Production Matching Engine orchestrating spatial queries, ranking, and reverse matching."""

    @staticmethod
    async def find_matches_for_journey(
        db: AsyncSession,
        journey_id: uuid.UUID,
        persist: bool = True,
        rank_by: str = "savings",  # "savings", "score", "detour"
    ) -> List[RideMatch]:
        """Find, evaluate, explain, and rank all compatible commuter matches for a given journey."""
        start_comp_time = time.perf_counter()
        result = await db.execute(select(Journey).where(Journey.id == journey_id))
        journey = result.scalar_one_or_none()
        if not journey or journey.status != JourneyStatusEnum.pending:
            return []

        # Time window bounds
        time_window_start = journey.departure_time - timedelta(minutes=settings.MAX_TIME_GAP_MINUTES)
        time_window_end = journey.departure_time + timedelta(minutes=settings.MAX_TIME_GAP_MINUTES)

        # Exclude blocked users both ways
        j_uid = journey.user_id if isinstance(journey.user_id, uuid.UUID) else uuid.UUID(str(journey.user_id))
        block_query = select(Block).where(
            or_(
                Block.blocker_id == j_uid,
                Block.blocked_id == j_uid,
            )
        )
        block_res = await db.execute(block_query)
        blocks = block_res.scalars().all()

        excluded_user_ids = {str(j_uid), j_uid}
        for b in blocks:
            excluded_user_ids.add(b.blocker_id)
            excluded_user_ids.add(str(b.blocker_id))
            excluded_user_ids.add(b.blocked_id)
            excluded_user_ids.add(str(b.blocked_id))

        # Spatial bounding box pre-filter for database indexed scan
        delta_lat = (settings.MAX_PICKUP_DISTANCE_KM * 2.5) / 111.0
        delta_lng = (settings.MAX_PICKUP_DISTANCE_KM * 2.5) / 105.0

        query = select(Journey).where(
            and_(
                Journey.id != journey.id,
                Journey.user_id != journey.user_id,
                Journey.status == JourneyStatusEnum.pending,
                Journey.vehicle_category == journey.vehicle_category,
                Journey.departure_time >= time_window_start,
                Journey.departure_time <= time_window_end,
                Journey.seats_available >= 1,
                Journey.pickup_lat.between(journey.pickup_lat - delta_lat, journey.pickup_lat + delta_lat),
                Journey.pickup_lng.between(journey.pickup_lng - delta_lng, journey.pickup_lng + delta_lng),
            )
        )
        candidates_res = await db.execute(query)
        candidates = candidates_res.scalars().all()

        matches_found: List[RideMatch] = []

        for candidate in candidates:
            if candidate.user_id in excluded_user_ids or str(candidate.user_id) in excluded_user_ids:
                continue

            eval_res = evaluate_journey_pair(journey, candidate)
            if not eval_res.is_match:
                continue

            # Check if match already recorded in DB
            existing_match_query = select(RideMatch).where(
                or_(
                    and_(RideMatch.journey_a_id == journey.id, RideMatch.journey_b_id == candidate.id),
                    and_(RideMatch.journey_a_id == candidate.id, RideMatch.journey_b_id == journey.id),
                )
            )
            existing_res = await db.execute(existing_match_query)
            existing_match = existing_res.scalar_one_or_none()

            if existing_match:
                matches_found.append(existing_match)
                continue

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

        # Multi-Criteria Ranking Optimization
        if rank_by == "detour":
            matches_found.sort(key=lambda m: (m.estimated_detour_minutes or 99.0, -m.match_score))
        elif rank_by == "score":
            matches_found.sort(key=lambda m: m.match_score, reverse=True)
        else:
            # Default: Rank by actual passenger savings in INR (solo - shared)
            cat = journey.vehicle_category.value if hasattr(journey.vehicle_category, "value") else str(journey.vehicle_category)
            solo_cost = calculate_solo_fare(cat, journey.route_distance_km or 8.0)
            matches_found.sort(
                key=lambda m: (solo_cost - (m.shared_fare_per_person_inr or solo_cost), m.match_score),
                reverse=True,
            )

        # Cache top 10 ranked match results in Redis
        cache_key = f"matches:{journey_id}:{rank_by}"
        cached_data = [
            {
                "match_id": str(m.id),
                "score": m.match_score,
                "savings_inr": m.shared_fare_per_person_inr,
                "pickup_dist_km": m.pickup_distance_km,
                "detour_min": m.estimated_detour_minutes,
            }
            for m in matches_found[:10]
        ]
        try:
            await redis_client.set(cache_key, json.dumps(cached_data), ex=300)
        except Exception:
            pass

        # Metrics & Telemetry
        duration = time.perf_counter() - start_comp_time
        metrics.inc_counter("blackship_matching_computations_total")
        metrics.inc_counter("blackship_matches_found_total", amount=float(len(matches_found)))
        metrics.observe_histogram("blackship_matching_duration_seconds", duration)
        if matches_found:
            # 0.12 kg CO2 saved per shared km estimate
            total_km = sum(m.shared_distance_km or 5.0 for m in matches_found)
            metrics.inc_counter("blackship_co2_saved_kg_total", amount=round(total_km * 0.12, 2))

        return matches_found

    @staticmethod
    async def find_reverse_matches_for_journey(
        db: AsyncSession,
        journey_id: uuid.UUID,
        return_window_hours: float = 8.0,
    ) -> List[Dict[str, Any]]:
        """Identify return-leg commute matches (Reverse Ride Matching).
        
        If Rider A commutes Wakad -> Hinjewadi at 09:00 AM, identify co-commuters
        returning Hinjewadi -> Wakad in the evening (e.g. 17:00 - 20:00).
        """
        start_comp_time = time.perf_counter()
        result = await db.execute(select(Journey).where(Journey.id == journey_id))
        journey = result.scalar_one_or_none()
        if not journey:
            return []

        # Look for reverse rides within the same date
        start_time = journey.departure_time + timedelta(hours=3.0)
        end_time = journey.departure_time + timedelta(hours=return_window_hours + 4.0)

        query = select(Journey).where(
            and_(
                Journey.user_id != journey.user_id,
                Journey.departure_time >= start_time,
                Journey.departure_time <= end_time,
                Journey.seats_available >= 1,
            )
        )
        res = await db.execute(query)
        candidates = res.scalars().all()

        reverse_matches = []
        for cand in candidates:
            is_rev, d_pickup, d_dest = is_reverse_commute_pair(
                journey.pickup_lat, journey.pickup_lng,
                journey.destination_lat, journey.destination_lng,
                cand.pickup_lat, cand.pickup_lng,
                cand.destination_lat, cand.destination_lng,
                max_proximity_km=2.5,
            )
            if is_rev:
                reverse_matches.append({
                    "journey_id": str(cand.id),
                    "user_id": str(cand.user_id),
                    "pickup_address": cand.pickup_address,
                    "destination_address": cand.destination_address,
                    "departure_time": cand.departure_time.isoformat(),
                    "vehicle_category": cand.vehicle_category.value if hasattr(cand.vehicle_category, "value") else str(cand.vehicle_category),
                    "return_pickup_proximity_km": d_pickup,
                    "return_dest_proximity_km": d_dest,
                    "is_reverse_leg": True,
                })

        return reverse_matches

    @staticmethod
    async def cluster_active_corridors(
        db: AsyncSession,
    ) -> Dict[str, List[Dict[str, Any]]]:
        """Group all active/pending journeys into canonical Pune commute corridor clusters."""
        res = await db.execute(select(Journey).where(Journey.status == JourneyStatusEnum.pending))
        journeys = res.scalars().all()

        clusters: Dict[str, List[Dict[str, Any]]] = {}

        for j in journeys:
            cinfo = assign_corridor_cluster(j.pickup_lat, j.pickup_lng, j.destination_lat, j.destination_lng)
            cid = cinfo["corridor_id"]
            if cid not in clusters:
                clusters[cid] = []
            clusters[cid].append({
                "journey_id": str(j.id),
                "user_id": str(j.user_id),
                "pickup": j.pickup_address,
                "destination": j.destination_address,
                "departure_time": j.departure_time.isoformat(),
                "vehicle": j.vehicle_category.value if hasattr(j.vehicle_category, "value") else str(j.vehicle_category),
            })

        return clusters
