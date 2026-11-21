"""Test suite for Black Ship Admin Dashboard and Operations APIs."""

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient

from app.core.database import AsyncSessionLocal, Base, engine
from app.main import app
from app.models.user import User


@pytest_asyncio.fixture(autouse=True)
async def setup_test_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest.mark.asyncio
async def test_admin_dashboard_and_operations():
    transport = ASGITransport(app=app)

    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # 1. Admin Web Dashboard HTML endpoint
        res = await ac.get("/admin")
        assert res.status_code == 200
        assert "BLACK SHIP ADMIN" in res.text

        # 2. Admin Stats
        res = await ac.get("/api/v1/admin/stats")
        assert res.status_code == 200
        stats = res.json()
        assert "total_users" in stats
        assert stats["platform_status"] == "operational"

        # 3. Create a user via normal flow and check admin list
        auth_headers = {"Authorization": "Bearer dev_admin_test_user"}
        profile_res = await ac.get("/api/v1/users/me", headers=auth_headers)
        assert profile_res.status_code == 200
        created_user = profile_res.json()
        user_id = created_user["id"]

        # 4. Admin Users list
        res = await ac.get("/api/v1/admin/users")
        assert res.status_code == 200
        users_list = res.json()
        assert len(users_list) >= 1
        assert any(u["id"] == user_id for u in users_list)

        # 5. Toggle user status (suspend)
        res = await ac.put(f"/api/v1/admin/users/{user_id}/status?is_active=false")
        assert res.status_code == 200
        assert res.json()["is_active"] is False

        # 6. Admin Journeys list
        res = await ac.get("/api/v1/admin/journeys")
        assert res.status_code == 200
        assert isinstance(res.json(), list)

        # 7. Admin SOS Alerts list
        res = await ac.get("/api/v1/admin/sos-alerts")
        assert res.status_code == 200
        assert isinstance(res.json(), list)
