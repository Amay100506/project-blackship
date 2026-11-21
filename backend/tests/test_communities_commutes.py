"""Integration tests for Communities and Scheduled Commutes."""

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient

from app.core.database import AsyncSessionLocal, Base, engine
from app.main import app


@pytest_asyncio.fixture(autouse=True)
async def setup_test_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest.mark.asyncio
async def test_communities_lifecycle():
    transport = ASGITransport(app=app)
    headers = {"Authorization": "Bearer dev_test_user_communities"}

    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # 1. Create a Community
        create_payload = {
            "name": "Wakad Residents Association",
            "description": "Daily Hinjewadi commuters from Wakad Chowk",
            "community_type": "residential",
            "is_public": True,
        }
        res = await ac.post("/api/v1/communities/", json=create_payload, headers=headers)
        assert res.status_code == 201, res.text
        comm_data = res.json()
        assert comm_data["name"] == "Wakad Residents Association"
        comm_id = comm_data["id"]

        # 2. List Communities
        res = await ac.get("/api/v1/communities/", headers=headers)
        assert res.status_code == 200
        communities = res.json()
        assert len(communities) >= 1
        assert any(c["id"] == comm_id for c in communities)

        # 3. Join Community with another user
        headers2 = {"Authorization": "Bearer dev_test_user_2"}
        res = await ac.post(f"/api/v1/communities/{comm_id}/join", headers=headers2)
        assert res.status_code == 200
        assert res.json()["message"] == "Successfully joined community"

        # 4. Leave Community
        res = await ac.delete(f"/api/v1/communities/{comm_id}/leave", headers=headers2)
        assert res.status_code == 200


@pytest.mark.asyncio
async def test_scheduled_commutes_lifecycle():
    transport = ASGITransport(app=app)
    headers = {"Authorization": "Bearer dev_test_commute_user"}

    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # 1. Register Scheduled Commute
        payload = {
            "pickup_lat": 18.5987,
            "pickup_lng": 73.7634,
            "pickup_address": "Wakad Chowk, Pune",
            "destination_lat": 18.5913,
            "destination_lng": 73.7389,
            "destination_address": "Hinjewadi Phase 1, Pune",
            "vehicle_category": "cab",
            "departure_time": "09:00",
            "days_of_week": ["monday", "tuesday", "wednesday", "thursday", "friday"],
            "is_active": True,
        }
        res = await ac.post("/api/v1/commutes/", json=payload, headers=headers)
        assert res.status_code == 201, res.text
        commute_data = res.json()
        assert commute_data["departure_time"] == "09:00"
        assert len(commute_data["days_of_week"]) == 5
        commute_id = commute_data["id"]

        # 2. List Commutes
        res = await ac.get("/api/v1/commutes/", headers=headers)
        assert res.status_code == 200
        my_commutes = res.json()
        assert len(my_commutes) == 1
        assert my_commutes[0]["id"] == commute_id

        # 3. Delete Commute
        res = await ac.delete(f"/api/v1/commutes/{commute_id}", headers=headers)
        assert res.status_code == 204
