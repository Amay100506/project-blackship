"""Smart Fare Engine for calculating pre-ride estimates and post-ride settlements."""

from __future__ import annotations

import logging
import uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.fare import FareEstimate, FareSettlement, SettlementStatusEnum
from app.models.group import MemberStatusEnum, RideGroup, RideMember
from app.models.journey import Journey
from app.schemas.schemas import FareBreakdownItem, FareBreakdownResponse
from app.services.matching_service import calculate_solo_fare

logger = logging.getLogger(__name__)


class FareService:
    """Manages pre-ride fare estimation, distance-weighted splits, and settlements."""

    @staticmethod
    async def calculate_or_get_estimate(
        db: AsyncSession,
        group_id: uuid.UUID,
    ) -> FareEstimate:
        """Calculate or retrieve the pre-ride fare estimate for a group."""
        # Check if estimate already exists
        res = await db.execute(
            select(FareEstimate).where(FareEstimate.group_id == group_id)
        )
        existing = res.scalar_one_or_none()
        if existing:
            return existing

        # Load group with members and journeys
        group_query = (
            select(RideGroup)
            .where(RideGroup.id == group_id)
            .options(
                selectinload(RideGroup.members).selectinload(RideMember.journey),
                selectinload(RideGroup.members).selectinload(RideMember.user),
            )
        )
        group_res = await db.execute(group_query)
        group = group_res.scalar_one_or_none()
        if not group:
            raise HTTPException(status_code=404, detail="Ride group not found")

        active_members = [
            m for m in group.members if m.status in (MemberStatusEnum.accepted, MemberStatusEnum.pending)
        ]
        num_members = max(1, len(active_members))

        # Calculate distances
        distances = [
            m.journey.route_distance_km or 10.0
            for m in active_members
            if m.journey is not None
        ]
        avg_dist = sum(distances) / len(distances) if distances else 10.0
        vehicle_cat = "cab"
        if active_members and active_members[0].journey:
            vehicle_cat = active_members[0].journey.vehicle_category.value

        solo_fare = calculate_solo_fare(vehicle_cat, avg_dist)
        # Shared fare with pooled discount
        shared_total = solo_fare * (1.0 + 0.15 * (num_members - 1))
        shared_per_person = round(shared_total / num_members, 2)
        savings_per_person = max(0.0, round(solo_fare - shared_per_person, 2))
        savings_pct = round((savings_per_person / solo_fare) * 100.0, 1) if solo_fare > 0 else 0.0

        estimate = FareEstimate(
            group_id=group.id,
            total_distance_km=round(avg_dist * 1.15, 2),
            solo_fare_inr=solo_fare,
            shared_fare_per_person_inr=shared_per_person,
            num_members=num_members,
            savings_per_person_inr=savings_per_person,
            savings_pct=savings_pct,
        )
        db.add(estimate)
        await db.commit()
        await db.refresh(estimate)
        return estimate

    @staticmethod
    async def get_breakdown(
        db: AsyncSession,
        group_id: uuid.UUID,
    ) -> FareBreakdownResponse:
        """Get per-person detailed fare breakdown for a group."""
        estimate = await FareService.calculate_or_get_estimate(db, group_id)

        # Load members
        group_query = (
            select(RideGroup)
            .where(RideGroup.id == group_id)
            .options(
                selectinload(RideGroup.members).selectinload(RideMember.journey),
                selectinload(RideGroup.members).selectinload(RideMember.user),
            )
        )
        res = await db.execute(group_query)
        group = res.scalar_one()

        active_members = [
            m for m in group.members if m.status == MemberStatusEnum.accepted
        ]
        total_fare = estimate.shared_fare_per_person_inr * max(1, len(active_members))

        breakdown_items = []
        for m in active_members:
            dist = (m.journey.route_distance_km if m.journey else 10.0) or 10.0
            breakdown_items.append(
                FareBreakdownItem(
                    user_id=m.user_id,
                    name=m.user.name if m.user else "Rider",
                    amount_inr=estimate.shared_fare_per_person_inr,
                    distance_share_km=round(dist, 2),
                )
            )

        return FareBreakdownResponse(
            group_id=group.id,
            total_distance_km=estimate.total_distance_km,
            total_fare_inr=round(total_fare, 2),
            per_person_base_inr=estimate.shared_fare_per_person_inr,
            breakdown=breakdown_items,
        )

    @staticmethod
    async def settle_fare(
        db: AsyncSession,
        group_id: uuid.UUID,
        user_id: uuid.UUID,
        actual_distance_km: Optional[float] = None,
        payment_method: Optional[str] = "cash/upi",
    ) -> FareSettlement:
        """Record post-trip actual settlement for a member."""
        estimate = await FareService.calculate_or_get_estimate(db, group_id)

        settlement = FareSettlement(
            group_id=group_id,
            user_id=user_id,
            amount_inr=estimate.shared_fare_per_person_inr,
            actual_distance_km=actual_distance_km or estimate.total_distance_km,
            payment_method=payment_method,
            status=SettlementStatusEnum.settled,
            settled_at=datetime.now(timezone.utc),
        )
        db.add(settlement)
        await db.commit()
        await db.refresh(settlement)
        return settlement
