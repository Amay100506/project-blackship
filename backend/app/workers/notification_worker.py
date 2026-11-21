"""Async background worker for processing outbound push notifications."""

from __future__ import annotations

import asyncio
import json
import logging

from app.core.redis_client import redis_client
from app.services.notification_service import NotificationService

logger = logging.getLogger("worker.notifications")


async def run_notification_worker():
    """Continuously poll Redis queue for push notification jobs."""
    logger.info("Notification worker started. Waiting for jobs on 'queue:notifications'...")
    while True:
        try:
            item = await redis_client.brpop("queue:notifications", timeout=5)
            if not item:
                continue

            _, payload_str = item
            data = json.loads(payload_str)
            token = data.get("fcm_token")
            title = data.get("title", "Black Ship")
            body = data.get("body", "")
            extra_data = data.get("data", {})

            if token:
                await NotificationService._send_fcm(
                    fcm_token=token,
                    title=title,
                    body=body,
                    data=extra_data,
                )
        except asyncio.CancelledError:
            break
        except Exception as exc:
            logger.error("Error sending push notification: %s", exc)
            await asyncio.sleep(2)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    asyncio.run(run_notification_worker())
