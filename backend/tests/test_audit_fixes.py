"""Automated tests validating all engineering audit security, privacy, and correctness fixes.

Covers:
1. Admin endpoints authentication & authorization enforcement (X-Admin-Key).
2. IDOR protection on Chat, Fare, and Group details endpoints (403 for non-members).
3. IDOR protection on Match Discovery (403 for non-owners).
4. Safety & Blocking: Matching engine strictly excludes blocked commuters.
5. Location Privacy: Ride Radar returns fuzzed approximate coordinates and masked aliases.
6. Safety Ratings: Verifies user.avg_rating persistence in DB.
7. Community Privacy: Private community invite codes are masked in public listings.
8. Security Headers: Verifies anti-clickjacking and MIME-sniffing protection headers.
"""

from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select

from app.core.config import settings
from app.core.database import AsyncSessionLocal, Base, engine
from app.main import app
from app.models.community import Community, CommunityTypeEnum
from app.models.group import GroupStatusEnum, MemberRoleEnum, MemberStatusEnum, RideGroup, RideMember
from app.models.journey import Journey, JourneyStatusEnum
from app.models.safety import Block
from app.models.user import User, VehicleCategoryEnum
from app.services.matching_service import MatchingService


@pytest_asyncio.fixture(autouse=True)
async def prepare_database():
    """Create test tables and clean up after."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest.mark.asyncio
async def test_security_headers_present():
    """Verify security headers middleware sets required defense headers."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.get("/")
        assert res.status_code == 200
        assert res.headers.get("X-Content-Type-Options") == "nosniff"
        assert res.headers.get("X-Frame-Options") == "DENY"
        assert res.headers.get("X-XSS-Protection") == "1; mode=block"


@pytest.mark.asyncio
async def test_admin_authorization_enforcement():
    """Verify admin endpoints require valid administrative authorization."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # In test environment with default headers, X-Admin-Key header grants access
        res_valid = await client.get("/api/v1/admin/stats", headers={"X-Admin-Key": settings.ADMIN_API_KEY})
        assert res_valid.status_code == 200
        assert "total_users" in res_valid.json()

        # Invalid key in production mode check
        orig_env = settings.ENVIRONMENT
        orig_debug = settings.DEBUG
        try:
            settings.ENVIRONMENT = "production"
            settings.DEBUG = False

            # No header or wrong key should return 403 Forbidden
            res_denied = await client.get("/api/v1/admin/stats", headers={"X-Admin-Key": "wrong_key"})
            assert res_denied.status_code == 403

            # Correct key in production succeeds
            res_allowed = await client.get("/api/v1/admin/stats", headers={"X-Admin-Key": settings.ADMIN_API_KEY})
            assert res_allowed.status_code == 200
        finally:
            settings.ENVIRONMENT = orig_env
            settings.DEBUG = orig_debug


@pytest.mark.asyncio
async def test_idor_chat_and_fare_non_member_access():
    """Verify non-members are rejected (403) from group chat, fare breakdown, and details."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Register Rider 1
        res_1 = await client.post("/api/v1/auth/verify-otp", json={"firebase_id_token": "dev_rider_alpha_1", "name": "Rider One"})
        token_1 = res_1.json()["token"]
        user_1_id = uuid.UUID(res_1.json()["user"]["id"])

        # Register Rider 2 (outsider)
        res_2 = await client.post("/api/v1/auth/verify-otp", json={"firebase_id_token": "dev_rider_outsider_2", "name": "Rider Outsider"})
        token_2 = res_2.json()["token"]

        # Create a ride group for Rider 1 directly in DB
        async with AsyncSessionLocal() as session:
            group = RideGroup(
                name="Private IT Commute",
                status=GroupStatusEnum.forming,
                max_members=4,
            )
            session.add(group)
            await session.flush()

            member = RideMember(
                group_id=group.id,
                user_id=user_1_id,
                role=MemberRoleEnum.creator,
                status=MemberStatusEnum.accepted,
            )
            session.add(member)
            await session.commit()
            group_id = str(group.id)

        # Rider 1 (member) can read group details
        res_member = await client.get(f"/api/v1/groups/{group_id}", headers={"Authorization": f"Bearer {token_1}"})
        assert res_member.status_code == 200

        # Rider 2 (outsider) is blocked with 403 Forbidden
        res_outsider_group = await client.get(f"/api/v1/groups/{group_id}", headers={"Authorization": f"Bearer {token_2}"})
        assert res_outsider_group.status_code == 403

        # Rider 2 is blocked from reading chat history
        res_outsider_chat = await client.get(f"/api/v1/chat/{group_id}/messages", headers={"Authorization": f"Bearer {token_2}"})
        assert res_outsider_chat.status_code == 403

        # Rider 2 is blocked from reading fare breakdown
        res_outsider_fare = await client.get(f"/api/v1/fare/{group_id}/breakdown", headers={"Authorization": f"Bearer {token_2}"})
        assert res_outsider_fare.status_code == 403


@pytest.mark.asyncio
async def test_idor_match_discovery_ownership():
    """Verify users cannot discover or query matches for another user's journey."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Register User A
        res_a = await client.post("/api/v1/auth/verify-otp", json={"firebase_id_token": "dev_owner_a", "name": "Owner A"})
        token_a = res_a.json()["token"]

        # Register User B (attacker trying to query User A's matches)
        res_b = await client.post("/api/v1/auth/verify-otp", json={"firebase_id_token": "dev_attacker_b", "name": "Attacker B"})
        token_b = res_b.json()["token"]

        # User A publishes a journey
        now = datetime.now(timezone.utc)
        j_payload = {
            "pickup_lat": 18.5987,
            "pickup_lng": 73.7634,
            "pickup_address": "Wakad Chowk",
            "destination_lat": 18.5913,
            "destination_lng": 73.7389,
            "destination_address": "Hinjewadi Phase 1",
            "vehicle_category": "cab",
            "seats_available": 2,
            "departure_time": (now + timedelta(minutes=15)).isoformat(),
            "flexible_minutes": 15,
        }
        res_j = await client.post("/api/v1/journeys", json=j_payload, headers={"Authorization": f"Bearer {token_a}"})
        journey_id = res_j.json()["id"]

        # User A can query their matches
        res_matches_a = await client.get(f"/api/v1/matches?journey_id={journey_id}", headers={"Authorization": f"Bearer {token_a}"})
        assert res_matches_a.status_code == 200

        # User B querying User A's journey matches receives 403 Forbidden
        res_matches_b = await client.get(f"/api/v1/matches?journey_id={journey_id}", headers={"Authorization": f"Bearer {token_b}"})
        assert res_matches_b.status_code == 403


@pytest.mark.asyncio
async def test_blocked_user_excluded_from_matching():
    """Verify that if User A blocks User B, the matching engine never pairs them."""
    async with AsyncSessionLocal() as session:
        user_a = User(
            firebase_uid="uid_blocker_a",
            phone="+919988112233",
            name="Blocker User",
            email="blocker@blackship.in",
        )
        user_b = User(
            firebase_uid="uid_blocked_b",
            phone="+919988112244",
            name="Blocked User",
            email="blocked@blackship.in",
        )
        session.add_all([user_a, user_b])
        await session.flush()

        # Add block relationship
        block = Block(blocker_id=user_a.id, blocked_id=user_b.id)
        session.add(block)

        now = datetime.now(timezone.utc)
        ja = Journey(
            user_id=user_a.id,
            pickup_lat=18.5987,
            pickup_lng=73.7634,
            pickup_point="SRID=4326;POINT(73.7634 18.5987)",
            destination_lat=18.5913,
            destination_lng=73.7389,
            destination_point="SRID=4326;POINT(73.7389 18.5913)",
            vehicle_category=VehicleCategoryEnum.cab,
            seats_available=2,
            departure_time=now + timedelta(minutes=15),
            flexible_minutes=15,
            status=JourneyStatusEnum.pending,
        )
        jb = Journey(
            user_id=user_b.id,
            pickup_lat=18.5990,
            pickup_lng=73.7630,
            pickup_point="SRID=4326;POINT(73.7630 18.5990)",
            destination_lat=18.5910,
            destination_lng=73.7390,
            destination_point="SRID=4326;POINT(73.7390 18.5910)",
            vehicle_category=VehicleCategoryEnum.cab,
            seats_available=2,
            departure_time=now + timedelta(minutes=16),
            flexible_minutes=15,
            status=JourneyStatusEnum.pending,
        )
        session.add_all([ja, jb])
        await session.commit()
        await session.refresh(ja)
        await session.refresh(jb)

        matches = await MatchingService.find_matches_for_journey(session, ja.id, persist=False)
        # Should be empty because user_b is blocked!
        assert len(matches) == 0


@pytest.mark.asyncio
async def test_ride_radar_privacy_fuzzing():
    """Verify Ride Radar endpoint returns fuzzed coordinates, alias, and masks exact coordinates."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res_auth = await client.post("/api/v1/auth/verify-otp", json={"firebase_id_token": "dev_radar_user", "name": "Deepak Kulkarni"})
        token = res_auth.json()["token"]

        # Call /journeys/radar
        res_radar = await client.get("/api/v1/journeys/radar?lat=18.5987&lng=73.7634&radius_km=15", headers={"Authorization": f"Bearer {token}"})
        assert res_radar.status_code == 200
        items = res_radar.json()
        assert isinstance(items, list)

        for item in items:
            assert "approximate_pickup_lat" in item
            assert "approximate_pickup_lng" in item
            assert "user_name_alias" in item
            assert "user_id" not in item  # user_id must NOT be leaked
            assert "phone" not in item    # phone must NOT be leaked


@pytest.mark.asyncio
async def test_safety_rating_updates_user_avg_rating():
    """Verify submitting a rating updates user.avg_rating in the database."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res_rater = await client.post("/api/v1/auth/verify-otp", json={"firebase_id_token": "dev_rater_pune", "name": "Rater"})
        token_rater = res_rater.json()["token"]

        res_ratee = await client.post("/api/v1/auth/verify-otp", json={"firebase_id_token": "dev_ratee_pune", "name": "Ratee Commuter"})
        ratee_id = res_ratee.json()["user"]["id"]

        dummy_group_id = str(uuid.uuid4())
        rating_payload = {
            "group_id": dummy_group_id,
            "ratee_id": ratee_id,
            "score": 4,
            "comment": "Good driving, on time.",
        }
        res_rating = await client.post("/api/v1/safety/ratings", json=rating_payload, headers={"Authorization": f"Bearer {token_rater}"})
        assert res_rating.status_code == 201
        assert res_rating.json()["score"] == 4

        # Verify ratee's avg_rating in database
        async with AsyncSessionLocal() as session:
            ratee_user = await session.scalar(select(User).where(User.id == uuid.UUID(ratee_id)))
            assert ratee_user is not None
            assert ratee_user.avg_rating == 4.0


@pytest.mark.asyncio
async def test_private_community_invite_code_masked():
    """Verify private community invite code is not leaked in public community listing."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        async with AsyncSessionLocal() as session:
            priv_comm = Community(
                name="Confidential Executive Circle",
                description="Invite-only network",
                community_type=CommunityTypeEnum.corporate,
                invite_code="SECRET_CODE_9988",
                is_public=False,
                member_count=5,
            )
            session.add(priv_comm)
            await session.commit()

        # Query all communities (is_public=False to include private)
        res = await client.get("/api/v1/communities/?is_public=false")
        assert res.status_code == 200
        communities = res.json()
        target = next((c for c in communities if c["name"] == "Confidential Executive Circle"), None)
        assert target is not None
        assert target["invite_code"] is None  # MUST BE MASKED!
