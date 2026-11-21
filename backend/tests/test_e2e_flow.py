"""Comprehensive End-to-End API Integration Test Suite for Black Ship.

Tests the full lifecycle of an intra-city ride-sharing coordination:
1. Health check & root endpoints
2. Authentication (phone OTP verify)
3. Profile update
4. Journey creation along Wakad-Hinjewadi corridor
5. Route matching (5-factor algorithm)
6. Group formation & request acceptance
7. Smart fare estimation & breakdown
8. Group chat messaging
9. Emergency SOS alert
10. Post-ride fare settlement & co-rider ratings
11. Savings dashboard verification
"""

import uuid
from datetime import datetime, timedelta, timezone

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient

from app.core.database import AsyncSessionLocal, Base, engine
from app.main import app


@pytest_asyncio.fixture(autouse=True)
async def setup_database():
    """Create all tables before running tests and teardown after."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest.mark.asyncio
async def test_complete_ride_sharing_lifecycle():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # ── 1. Health Checks ──────────────────────────────────────────────────
        root_res = await client.get("/")
        assert root_res.status_code == 200
        assert root_res.json()["service"] == "Black Ship Platform API"

        health_res = await client.get("/health")
        assert health_res.status_code == 200
        assert health_res.json()["status"] == "ok"

        # ── 2. User Authentication ────────────────────────────────────────────
        auth_payload_a = {
            "firebase_id_token": "dev_token_user_rahul",
            "name": "Rahul Sharma",
            "phone": "+919820011001",
        }
        res_a = await client.post("/api/v1/auth/verify-otp", json=auth_payload_a)
        assert res_a.status_code == 200
        data_a = res_a.json()
        assert data_a["user"]["name"] == "Rahul Sharma"
        token_a = data_a["token"]

        headers_a = {"Authorization": f"Bearer {token_a}"}

        # User B (Pooja)
        auth_payload_b = {
            "firebase_id_token": "dev_token_user_pooja",
            "name": "Pooja Kulkarni",
            "phone": "+919820011002",
        }
        res_b = await client.post("/api/v1/auth/verify-otp", json=auth_payload_b)
        assert res_b.status_code == 200
        headers_b = {"Authorization": f"Bearer {res_b.json()['token']}"}

        # ── 3. Profile Updates ────────────────────────────────────────────────
        patch_res = await client.patch(
            "/api/v1/users/me",
            json={"preferred_vehicle": "cab", "bio": "Tech Lead commuting to Hinjewadi Phase 1"},
            headers=headers_a,
        )
        assert patch_res.status_code == 200
        assert patch_res.json()["preferred_vehicle"] == "cab"

        # ── 4. Publish Journeys ───────────────────────────────────────────────
        now = datetime.now(timezone.utc)
        journey_a_payload = {
            "pickup_address": "Wakad Chowk, Pune",
            "pickup_lat": 18.5987,
            "pickup_lng": 73.7634,
            "destination_address": "Hinjewadi Phase 1 (Wipro Circle), Pune",
            "destination_lat": 18.5913,
            "destination_lng": 73.7389,
            "vehicle_category": "cab",
            "seats_available": 2,
            "departure_time": (now + timedelta(minutes=15)).isoformat(),
            "flexible_minutes": 15,
        }
        j_res_a = await client.post("/api/v1/journeys", json=journey_a_payload, headers=headers_a)
        assert j_res_a.status_code == 201
        journey_a_id = j_res_a.json()["id"]

        # Journey B: 300m away pickup, 480m away destination, departing 5 mins later
        journey_b_payload = {
            "pickup_address": "Wakad Bridge, Pune",
            "pickup_lat": 18.6010,
            "pickup_lng": 73.7650,
            "destination_address": "Hinjewadi Phase 1 (Quadron), Pune",
            "destination_lat": 18.5890,
            "destination_lng": 73.7350,
            "vehicle_category": "cab",
            "seats_available": 2,
            "departure_time": (now + timedelta(minutes=20)).isoformat(),
            "flexible_minutes": 15,
        }
        j_res_b = await client.post("/api/v1/journeys", json=journey_b_payload, headers=headers_b)
        assert j_res_b.status_code == 201
        journey_b_id = j_res_b.json()["id"]

        # ── 5. Matching Engine Evaluation ─────────────────────────────────────
        matches_res = await client.get(f"/api/v1/matches?journey_id={journey_a_id}", headers=headers_a)
        assert matches_res.status_code == 200
        matches = matches_res.json()
        assert len(matches) >= 1
        best_match = matches[0]
        assert best_match["match_score"] >= 60.0
        assert best_match["pickup_distance_km"] <= 1.5
        match_id = best_match["id"]

        # ── 6. Group Formation & Request Acceptance ───────────────────────────
        group_payload = {
            "match_id": match_id,
            "name": "Wakad to Hinjewadi Carpool",
            "max_members": 4,
        }
        group_res = await client.post("/api/v1/groups", json=group_payload, headers=headers_a)
        assert group_res.status_code == 201
        group_id = group_res.json()["id"]

        # User B accepts the invitation to form the confirmed group
        accept_res = await client.post(f"/api/v1/groups/{group_id}/accept", headers=headers_b)
        assert accept_res.status_code == 200
        assert accept_res.json()["status"] == "accepted"

        # ── 7. Smart Fare Engine: Estimate & Breakdown ────────────────────────
        estimate_res = await client.get(f"/api/v1/fare/{group_id}/estimate", headers=headers_a)
        assert estimate_res.status_code == 200
        estimate_data = estimate_res.json()
        assert estimate_data["shared_fare_per_person_inr"] > 0
        assert estimate_data["savings_per_person_inr"] > 0

        breakdown_res = await client.get(f"/api/v1/fare/{group_id}/breakdown", headers=headers_a)
        assert breakdown_res.status_code == 200
        breakdown_data = breakdown_res.json()
        assert len(breakdown_data["breakdown"]) >= 1

        # ── 8. Live In-Ride Chat Messaging ────────────────────────────────────
        msg_payload = {"content": "Hey Rahul! I am waiting near Wakad Bridge."}
        msg_res = await client.post(f"/api/v1/chat/{group_id}/messages", json=msg_payload, headers=headers_b)
        assert msg_res.status_code == 201
        assert msg_res.json()["content"] == msg_payload["content"]

        # Fetch chat history
        chat_history = await client.get(f"/api/v1/chat/{group_id}/messages", headers=headers_a)
        assert chat_history.status_code == 200
        assert len(chat_history.json()) >= 1

        # ── 9. Emergency SOS Alert ────────────────────────────────────────────
        sos_payload = {
            "group_id": group_id,
            "lat": 18.5950,
            "lng": 73.7500,
            "message": "Testing emergency alert signal",
        }
        sos_res = await client.post("/api/v1/safety/sos", json=sos_payload, headers=headers_a)
        assert sos_res.status_code == 200
        assert sos_res.json()["status"] == "SOS_BROADCAST_SENT"

        # ── 10. Post-Ride Fare Settlement & Ratings ───────────────────────────
        settle_payload = {"actual_distance_km": 7.8, "payment_method": "UPI"}
        settle_res = await client.post(f"/api/v1/fare/{group_id}/settle", json=settle_payload, headers=headers_a)
        assert settle_res.status_code == 200
        assert settle_res.json()["status"] == "settled"

        # Rahul rates Pooja 5 stars
        rate_payload = {
            "group_id": group_id,
            "ratee_id": res_b.json()["user"]["id"],
            "score": 5,
            "comment": "Punctual, friendly and great co-passenger!",
        }
        rate_res = await client.post("/api/v1/safety/ratings", json=rate_payload, headers=headers_a)
        assert rate_res.status_code == 201
        assert rate_res.json()["score"] == 5

        # ── 11. Savings Dashboard ─────────────────────────────────────────────
        savings_res = await client.get("/api/v1/savings/summary", headers=headers_a)
        assert savings_res.status_code == 200
        savings_data = savings_res.json()
        assert savings_data["total_rides"] >= 1
        assert savings_data["total_savings_inr"] > 0
        assert savings_data["co2_saved_kg"] > 0
