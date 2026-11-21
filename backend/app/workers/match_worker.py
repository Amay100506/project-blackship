"""Async background worker for processing ride match queue."""

from __future__ import annotations

import asyncio
import json
import logging
import uuid

from app.core.database import AsyncSessionLocal
from app.core.redis_client import redis_client
from app.services.matching_service import MatchingService
from app.services.notification_service import NotificationService
from app.models.communication import NotificationTypeEnum

logger = logging.getLogger("worker.matching")


async def run_match_worker():
    """Continuously poll Redis queue for new matching tasks."""
    logger.info("Match worker started. Waiting for jobs on 'queue:matching'...")
    while True:
        try:
            # BRPOP blocks until an item is available
            item = await redis_client.brpop("queue:matching", timeout=5)
            if not item:
                continue

            _, payload_str = item
            data = json.loads(payload_str)
            journey_id = uuid.UUID(data["journey_id"])

            logger.info("Evaluating matches for journey %s", journey_id)
            async with AsyncSessionLocal() as db:
                matches = await MatchingService.find_matches_for_journey(db, journey_id, persist=True)
                if matches:
                    logger.info("Found %d matches for journey %s", len(matches), journey_id)
                    user_id = uuid.UUID(data["user_id"])
                    await NotificationService.create_notification(
                        db=db,
                        user_id=user_id,
                        type=NotificationTypeEnum.match_found,
                        title="Ride Matches Found! 🚗",
                        body=f"Found {len(matches)} commuters traveling along your route.",
                        data={"journey_id": str(journey_id), "count": len(matches)},
                    )
        except asyncio.CancelledError:
            logger.info("Match worker shutting down...")
            break
        except Exception as exc:
            logger.error("Error processing match job: %s", exc, exc_info=True)
            await asyncio.sleep(2)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    asyncio.run(run_match_worker())
