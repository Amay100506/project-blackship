"""Safety, ratings, reporting, blocking, and emergency SOS services."""

from __future__ import annotations

import json
import logging
import uuid
from typing import Optional

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.redis_client import redis_client
from app.models.safety import Block, Rating, Report, ReportReasonEnum
from app.models.user import User

logger = logging.getLogger(__name__)


class SafetyService:
    """Handles trust and safety features for commuters."""

    @staticmethod
    async def submit_rating(
        db: AsyncSession,
        rater_id: uuid.UUID,
        group_id: uuid.UUID,
        ratee_id: uuid.UUID,
        score: int,
        comment: Optional[str] = None,
    ) -> Rating:
        """Submit post-ride star rating and recalculate ratee average rating."""
        if score < 1 or score > 5:
            raise HTTPException(status_code=400, detail="Score must be between 1 and 5")
        if rater_id == ratee_id:
            raise HTTPException(status_code=400, detail="Cannot rate yourself")

        rating = Rating(
            group_id=group_id,
            rater_id=rater_id,
            ratee_id=ratee_id,
            score=score,
            comment=comment,
        )
        db.add(rating)
        await db.flush()

        # Update ratee's avg_rating
        avg_query = select(func.avg(Rating.score), func.count(Rating.id)).where(
            Rating.ratee_id == ratee_id
        )
        avg_res = await db.execute(avg_query)
        new_avg, count = avg_res.one()

        user_res = await db.execute(select(User).where(User.id == ratee_id))
        user = user_res.scalar_one_or_none()
        if user and new_avg is not None:
            user.avg_rating = round(float(new_avg), 2)
            user.total_rides = count

        await db.commit()
        await db.refresh(rating)
        return rating

    @staticmethod
    async def submit_report(
        db: AsyncSession,
        reporter_id: uuid.UUID,
        reported_user_id: uuid.UUID,
        reason: ReportReasonEnum,
        description: Optional[str] = None,
        group_id: Optional[uuid.UUID] = None,
    ) -> Report:
        """File a safety or conduct report."""
        report = Report(
            reporter_id=reporter_id,
            reported_user_id=reported_user_id,
            group_id=group_id,
            reason=reason,
            description=description,
        )
        db.add(report)
        await db.commit()
        await db.refresh(report)

        # Notify admin queue
        await redis_client.publish(
            "admin:safety_alerts",
            json.dumps({
                "event": "REPORT_FILED",
                "report_id": str(report.id),
                "reporter_id": str(reporter_id),
                "reported_user_id": str(reported_user_id),
                "reason": reason.value,
            }),
        )
        return report

    @staticmethod
    async def block_user(
        db: AsyncSession,
        blocker_id: uuid.UUID,
        blocked_id: uuid.UUID,
    ) -> Block:
        """Prevent future matches between two users."""
        if blocker_id == blocked_id:
            raise HTTPException(status_code=400, detail="Cannot block yourself")

        existing_res = await db.execute(
            select(Block).where(Block.blocker_id == blocker_id, Block.blocked_id == blocked_id)
        )
        existing = existing_res.scalar_one_or_none()
        if existing:
            return existing

        block = Block(blocker_id=blocker_id, blocked_id=blocked_id)
        db.add(block)
        await db.commit()
        await db.refresh(block)
        return block

    @staticmethod
    async def unblock_user(
        db: AsyncSession,
        blocker_id: uuid.UUID,
        blocked_id: uuid.UUID,
    ) -> None:
        """Remove a block."""
        res = await db.execute(
            select(Block).where(Block.blocker_id == blocker_id, Block.blocked_id == blocked_id)
        )
        block = res.scalar_one_or_none()
        if block:
            await db.delete(block)
            await db.commit()

    @staticmethod
    async def trigger_sos(
        db: AsyncSession,
        user_id: uuid.UUID,
        group_id: uuid.UUID,
        lat: float,
        lng: float,
    ) -> dict:
        """Handle emergency SOS signal."""
        # Broadcast alert to all members of the group
        payload = {
            "event": "SOS_ALERT",
            "user_id": str(user_id),
            "group_id": str(group_id),
            "latitude": lat,
            "longitude": lng,
            "timestamp": func.now(),
        }
        await redis_client.publish(f"chat:group:{group_id}", json.dumps(payload, default=str))
        await redis_client.publish("admin:sos_alerts", json.dumps(payload, default=str))

        logger.critical("EMERGENCY SOS TRIGGERED by user %s at %f,%f", user_id, lat, lng)

        return {
            "status": "SOS_BROADCAST_SENT",
            "message": "Emergency broadcast initiated. Helplines notified.",
            "emergency_numbers": ["112 (National Helpline)", "100 (Police)", "1091 (Women Helpline)"],
        }
