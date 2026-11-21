"""Automated test suite verifying the 3 new major mobility & safety capabilities:

1. Women-Only Commute Mode (strict gender verification, match rejection, radar filtering).
2. Smart Corridor Hubs (virtual low-detour meeting points, proximity sorting).
3. Emergency Web Live-Tracking Link (/track/{token} public page and live GPS update API).
"""

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
import uuid
from datetime import datetime, timedelta, timezone

from app.main import app
from app.core.database import Base, engine, AsyncSessionLocal
from app.core.security import create_access_token
from app.models.journey import Journey, JourneyStatusEnum
from app.models.user import GenderEnum, User, VehicleCategoryEnum
from app.services.matching_service import evaluate_journey_pair


@pytest_asyncio.fixture(autouse=True)
async def setup_test_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest.mark.asyncio
async def test_women_only_commute_creation_and_authorization():
    """Verify women-only journey creation is restricted to female commuters."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        async with AsyncSessionLocal() as db:
            female_user = User(
                firebase_uid="female_user_pune",
                phone="+919811122233",
                name="Ananya Sharma",
                gender=GenderEnum.female,
                preferred_vehicle=VehicleCategoryEnum.car,
            )
            male_user = User(
                firebase_uid="male_user_pune",
                phone="+919844455566",
                name="Rahul Patil",
                gender=GenderEnum.male,
                preferred_vehicle=VehicleCategoryEnum.car,
            )
            db.add_all([female_user, male_user])
            await db.commit()
            await db.refresh(female_user)
            await db.refresh(male_user)

            token_female = create_access_token({"sub": female_user.firebase_uid, "phone": female_user.phone})
            token_male = create_access_token({"sub": male_user.firebase_uid, "phone": male_user.phone})

        headers_f = {"Authorization": f"Bearer {token_female}"}
        headers_m = {"Authorization": f"Bearer {token_male}"}

        payload = {
            "pickup_lat": 18.5987,
            "pickup_lng": 73.7684,
            "pickup_address": "Wakad Flyover Hub",
            "destination_lat": 18.5912,
            "destination_lng": 73.7389,
            "destination_address": "Hinjewadi Phase 1",
            "vehicle_category": "car",
            "seats_available": 2,
            "departure_time": (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat(),
            "flexible_minutes": 15,
            "is_women_only": True,
        }

        # 1. Male user attempts to create women-only ride -> 400 Bad Request
        resp_m = await client.post("/api/v1/journeys", json=payload, headers=headers_m)
        assert resp_m.status_code == 400
        assert "Women-only commute mode is strictly available for female commuters" in resp_m.json()["detail"]

        # 2. Female user creates women-only ride -> 201 Created
        resp_f = await client.post("/api/v1/journeys", json=payload, headers=headers_f)
        assert resp_f.status_code == 201
        data = resp_f.json()
        assert data["is_women_only"] is True


@pytest.mark.asyncio
async def test_women_only_matching_constraint():
    """Verify matching engine rejects cross-gender pairings if women-only mode is active."""
    dep_time = datetime.now(timezone.utc) + timedelta(hours=2)

    uid_f1 = uuid.uuid4()
    uid_f2 = uuid.uuid4()
    uid_m = uuid.uuid4()

    user_f1 = User(id=uid_f1, firebase_uid="u_f1", phone="+91981", name="Priya", gender=GenderEnum.female)
    user_f2 = User(id=uid_f2, firebase_uid="u_f2", phone="+91982", name="Deepa", gender=GenderEnum.female)
    user_m = User(id=uid_m, firebase_uid="u_m", phone="+91983", name="Suresh", gender=GenderEnum.male)

    # Wakad -> Hinjewadi
    j_f1 = Journey(
        user_id=uid_f1,
        pickup_lat=18.5987, pickup_lng=73.7684,
        destination_lat=18.5912, destination_lng=73.7389,
        vehicle_category=VehicleCategoryEnum.car,
        departure_time=dep_time,
        flexible_minutes=15,
        seats_available=2,
        is_women_only=True,
    )
    j_f1.user = user_f1

    j_f2 = Journey(
        user_id=uid_f2,
        pickup_lat=18.5989, pickup_lng=73.7682,
        destination_lat=18.5910, destination_lng=73.7387,
        vehicle_category=VehicleCategoryEnum.car,
        departure_time=dep_time + timedelta(minutes=5),
        flexible_minutes=15,
        seats_available=2,
        is_women_only=True,
    )
    j_f2.user = user_f2

    j_m = Journey(
        user_id=uid_m,
        pickup_lat=18.5989, pickup_lng=73.7682,
        destination_lat=18.5910, destination_lng=73.7387,
        vehicle_category=VehicleCategoryEnum.car,
        departure_time=dep_time + timedelta(minutes=5),
        flexible_minutes=15,
        seats_available=2,
        is_women_only=False,
    )
    j_m.user = user_m

    # 1. Matching two female commuters with women-only active -> Match OK
    res_ff = evaluate_journey_pair(j_f1, j_f2)
    assert res_ff.is_match is True

    # 2. Matching female (women-only) with male commuter -> Hard rejection
    res_fm = evaluate_journey_pair(j_f1, j_m)
    assert res_fm.is_match is False
    assert "Women-only safety constraint" in (res_fm.rejection_reason or "")


@pytest.mark.asyncio
async def test_smart_corridor_hubs_api():
    """Verify Smart Corridor Hubs listing and geographic proximity sorting."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # All hubs
        resp = await client.get("/api/v1/corridors/hubs")
        assert resp.status_code == 200
        hubs = resp.json()
        assert len(hubs) >= 8

        # Filter by corridor
        resp_filtered = await client.get("/api/v1/corridors/hubs?corridor=wakad_hinjewadi")
        assert resp_filtered.status_code == 200
        assert all(h["corridor"] == "wakad_hinjewadi" for h in resp_filtered.json())

        # Proximity query near Wakad Flyover
        resp_near = await client.get("/api/v1/corridors/hubs?near_lat=18.5987&near_lng=73.7684")
        assert resp_near.status_code == 200
        nearest = resp_near.json()[0]
        assert nearest["id"] == "wakad_flyover"
        assert nearest["distance_km"] == 0.0
        assert "CCTV Surveillance" in nearest["safety_features"]

        # Corridors overview
        resp_overview = await client.get("/api/v1/corridors/corridors-overview")
        assert resp_overview.status_code == 200
        assert resp_overview.json()["city"] == "Pune"


@pytest.mark.asyncio
async def test_emergency_web_live_tracking_link():
    """Verify generating and consuming public live web trip tracking links."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        async with AsyncSessionLocal() as db:
            user = User(
                firebase_uid="track_user_pune",
                phone="+919877700011",
                name="Neha Deshmukh",
                gender=GenderEnum.female,
                preferred_vehicle=VehicleCategoryEnum.car,
            )
            db.add(user)
            await db.commit()
            await db.refresh(user)

            journey = Journey(
                user_id=user.id,
                pickup_lat=18.5987,
                pickup_lng=73.7684,
                pickup_point="POINT(73.7684 18.5987)",
                pickup_address="Wakad Flyover Hub",
                destination_lat=18.5912,
                destination_lng=73.7389,
                destination_point="POINT(73.7389 18.5912)",
                destination_address="Hinjewadi Phase 1",
                vehicle_category=VehicleCategoryEnum.car,
                departure_time=datetime.now(timezone.utc) + timedelta(minutes=15),
                status=JourneyStatusEnum.active,
                is_women_only=True,
            )
            db.add(journey)
            await db.commit()
            await db.refresh(journey)

            token_user = create_access_token({"sub": user.firebase_uid, "phone": user.phone})

        headers = {"Authorization": f"Bearer {token_user}"}

        # 1. Generate live tracking link
        share_resp = await client.post(f"/api/v1/safety/share-trip/{journey.id}", headers=headers)
        assert share_resp.status_code == 200
        share_data = share_resp.json()
        assert "tracking_token" in share_data
        assert "tracking_url" in share_data
        tracking_token = share_data["tracking_token"]

        # 2. Public Live Data API (Unauthenticated for family/contacts)
        live_resp = await client.get(f"/api/v1/safety/track/{tracking_token}/live")
        assert live_resp.status_code == 200
        live_data = live_resp.json()
        assert live_data["commuter_name"] == "Neha"
        assert live_data["is_women_only"] is True
        assert live_data["current_lat"] == 18.5987

        # 3. Update vehicle live location
        loc_resp = await client.post(
            f"/api/v1/safety/track/{tracking_token}/location?lat=18.5950&lng=73.7550"
        )
        assert loc_resp.status_code == 200
        assert loc_resp.json()["current_lat"] == 18.5950

        # Verify live data updated
        updated_live = await client.get(f"/api/v1/safety/track/{tracking_token}/live")
        assert updated_live.json()["current_lat"] == 18.5950

        # 4. Public Web Page Endpoint (/track/{token})
        page_resp = await client.get(f"/track/{tracking_token}")
        assert page_resp.status_code == 200
        assert "text/html" in page_resp.headers["content-type"]
        html = page_resp.text
        assert "Live Journey Tracking" in html
        assert "OpenStreetMap" in html
        assert "Call Police (112)" in html
        assert "Women Helpline (1091)" in html
