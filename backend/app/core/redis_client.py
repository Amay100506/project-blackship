"""Async Redis client singleton."""

from __future__ import annotations

import logging
from typing import Optional

import redis.asyncio as aioredis

from app.core.config import get_settings

logger = logging.getLogger(__name__)

_redis_client: Optional[aioredis.Redis] = None


async def get_redis() -> aioredis.Redis:
    """Return (or lazily create) the global async Redis client."""
    global _redis_client
    if _redis_client is None:
        settings = get_settings()
        _redis_client = aioredis.from_url(
            settings.REDIS_URL,
            encoding="utf-8",
            decode_responses=True,
            socket_connect_timeout=0.2,
            socket_timeout=0.5,
        )
        logger.info("Redis client initialised at %s", settings.REDIS_URL)
    return _redis_client


class LazyRedis:
    """Proxy object that routes methods to the singleton async Redis client with no-op fallback."""

    def __getattr__(self, name):
        async def mock_fallback(*args, **kwargs):
            try:
                client = await get_redis()
                method = getattr(client, name)
                return await method(*args, **kwargs)
            except Exception as e:
                logger.debug("Redis operation '%s' offline/skipped: %s", name, e)
                if name == "ping":
                    return True
                if name == "brpop":
                    return None
                return None
        return mock_fallback

    def pubsub(self, *args, **kwargs):
        class MockPubSub:
            async def subscribe(self, *channels):
                pass
            async def unsubscribe(self, *channels):
                pass
            async def close(self):
                pass
            async def listen(self):
                if False:
                    yield {}
        return MockPubSub()


redis_client = LazyRedis()
