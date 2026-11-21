"""Production-grade rate limiting middleware and dependencies.

Supports Redis-backed sliding window with in-memory fallback for local development and testing.
"""

from __future__ import annotations

import logging
import time
from collections import defaultdict
from typing import Callable, Optional
from fastapi import HTTPException, Request, Response, status

from app.core.redis_client import get_redis

logger = logging.getLogger(__name__)

# In-memory sliding window store: key -> list of float timestamps
_memory_rate_limit_store: dict[str, list[float]] = defaultdict(list)
_LAST_CLEANUP = time.monotonic()
_REDIS_OFFLINE_UNTIL: float = 0.0


def _cleanup_memory_store(now: float, window_seconds: int = 120):
    """Periodically evict expired records from in-memory fallback store."""
    global _LAST_CLEANUP
    if now - _LAST_CLEANUP < 60:
        return
    _LAST_CLEANUP = now
    cutoff = now - window_seconds
    for key in list(_memory_rate_limit_store.keys()):
        _memory_rate_limit_store[key] = [t for t in _memory_rate_limit_store[key] if t > cutoff]
        if not _memory_rate_limit_store[key]:
            _memory_rate_limit_store.pop(key, None)


async def check_rate_limit(
    key: str,
    max_requests: int = 60,
    window_seconds: int = 60,
) -> tuple[bool, int, int]:
    """Check if the given key has exceeded the allowed request quota.

    Returns:
        (allowed: bool, remaining: int, retry_after: int)
    """
    global _REDIS_OFFLINE_UNTIL
    now = time.time()
    
    # Check Redis first if not temporarily circuit-broken
    if now > _REDIS_OFFLINE_UNTIL:
        try:
            redis = await get_redis()
            # Redis sorted-set sliding window
            redis_key = f"ratelimit:{key}"
            pipe = redis.pipeline()
            pipe.zremrangebyscore(redis_key, 0, now - window_seconds)
            pipe.zadd(redis_key, {str(now): now})
            pipe.zcard(redis_key)
            pipe.expire(redis_key, window_seconds + 5)
            results = await pipe.execute()
            current_count = results[2]
            remaining = max(0, max_requests - current_count)
            allowed = current_count <= max_requests
            retry_after = window_seconds if not allowed else 0
            return allowed, remaining, retry_after
        except Exception as exc:
            logger.debug("Redis rate limiter unavailable (%s); using in-memory store for 15s", exc)
            _REDIS_OFFLINE_UNTIL = now + 15.0

    # In-memory fallback
    _cleanup_memory_store(now, window_seconds)
    timestamps = _memory_rate_limit_store[key]
    cutoff = now - window_seconds
    # filter timestamps within window
    timestamps = [t for t in timestamps if t > cutoff]
    if len(timestamps) < max_requests:
        timestamps.append(now)
        _memory_rate_limit_store[key] = timestamps
        remaining = max_requests - len(timestamps)
        return True, remaining, 0
    else:
        oldest = timestamps[0]
        retry_after = max(1, int(window_seconds - (now - oldest)))
        return False, 0, retry_after


class RateLimiter:
    """FastAPI Dependency for declarative route rate limiting."""

    def __init__(self, requests: int = 60, window_seconds: int = 60, key_prefix: str = "generic"):
        self.requests = requests
        self.window_seconds = window_seconds
        self.key_prefix = key_prefix

    async def __call__(self, request: Request, response: Response):
        # Client identification: Forwarded-For or client IP
        client_ip = (
            request.headers.get("x-forwarded-for", "").split(",")[0].strip()
            or (request.client.host if request.client else "unknown")
        )
        rate_key = f"{self.key_prefix}:{client_ip}"
        allowed, remaining, retry_after = await check_rate_limit(
            rate_key,
            max_requests=self.requests,
            window_seconds=self.window_seconds,
        )

        response.headers["X-RateLimit-Limit"] = str(self.requests)
        response.headers["X-RateLimit-Remaining"] = str(remaining)

        if not allowed:
            response.headers["Retry-After"] = str(retry_after)
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many requests. Please slow down and try again later.",
                headers={"Retry-After": str(retry_after)},
            )
        return True
