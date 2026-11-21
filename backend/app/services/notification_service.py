"""Push notification service using Firebase Cloud Messaging and in-app inbox."""

from __future__ import annotations

import logging
import uuid
from typing import Any, Dict, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.communication import Notification, NotificationTypeEnum
from app.models.user import User

logger = logging.getLogger(__name__)


class NotificationService:
    """Dispatches notifications to users via FCM and persists in-app notification records."""

    @staticmethod
    async def create_notification(
        db: AsyncSession,
        user_id: uuid.UUID,
        type: NotificationTypeEnum,
        title: str,
        body: str,
        data: Optional[Dict[str, Any]] = None,
    ) -> Notification:
        """Save notification in the database."""
        notification = Notification(
            user_id=user_id,
            type=type,
            title=title,
            body=body,
            data=data or {},
        )
        db.add(notification)
        await db.commit()
        await db.refresh(notification)

        # Attempt to deliver FCM push notification if Firebase Admin is configured
        try:
            user_res = await db.execute(select(User).where(User.id == user_id))
            user = user_res.scalar_one_or_none()
            if user and user.fcm_token:
                await NotificationService._send_fcm(user.fcm_token, title, body, data)
        except Exception as exc:
            logger.warning("Failed to send FCM push to user %s: %s", user_id, exc)

        return notification

    @staticmethod
    async def _send_fcm(
        fcm_token: str,
        title: str,
        body: str,
        data: Optional[Dict[str, Any]] = None,
    ) -> None:
        """Send message via Firebase Admin SDK."""
        try:
            from firebase_admin import messaging
            msg = messaging.Message(
                notification=messaging.Notification(title=title, body=body),
                data={k: str(v) for k, v in (data or {}).items()},
                token=fcm_token,
            )
            messaging.send(msg)
        except ImportError:
            logger.info("firebase_admin not installed; skipping live FCM")
        except Exception as e:
            logger.debug("FCM send error: %s", e)
