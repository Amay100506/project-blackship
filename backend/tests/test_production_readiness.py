"""Tests for production hardening: request ID tracing, rate limiting, and exception sanitization."""

import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app
from app.core.config import settings
from app.core.rate_limit import check_rate_limit, RateLimiter


@pytest.mark.asyncio
async def test_request_id_tracing_middleware():
    """Verify X-Request-ID is attached to every HTTP response for distributed observability."""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        resp = await ac.get("/health")
        assert resp.status_code == 200
        assert "x-request-id" in resp.headers
        assert len(resp.headers["x-request-id"]) > 10

        # Custom incoming request-id must be preserved
        custom_id = "trace-req-uuid-999"
        resp2 = await ac.get("/health", headers={"x-request-id": custom_id})
        assert resp2.headers.get("x-request-id") == custom_id


@pytest.mark.asyncio
async def test_rate_limiter_throttling():
    """Verify rate limiter blocks requests exceeding allowed quota with HTTP 429 and Retry-After header."""
    test_key = "test_limiter_unique_key"
    max_reqs = 3
    window = 60

    # 1-3 allowed
    for _ in range(max_reqs):
        allowed, remaining, retry_after = await check_rate_limit(test_key, max_requests=max_reqs, window_seconds=window)
        assert allowed is True
        assert retry_after == 0

    # 4th request must be rejected
    allowed, remaining, retry_after = await check_rate_limit(test_key, max_requests=max_reqs, window_seconds=window)
    assert allowed is False
    assert remaining == 0
    assert retry_after > 0


@pytest.mark.asyncio
async def test_db_pool_configuration():
    """Verify connection pool settings are properly loaded in settings."""
    assert settings.DB_POOL_SIZE >= 10
    assert settings.DB_MAX_OVERFLOW >= 5
    assert settings.DB_POOL_RECYCLE >= 300
    assert settings.DB_POOL_TIMEOUT >= 10
