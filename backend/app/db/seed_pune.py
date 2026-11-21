"""Seed script for Pune Pilot Corridor (Hinjewadi - Wakad - Baner - Kharadi).

Populates test users, verified profiles, active journeys, and runs matching engine
to provide rich sample data for app development and demonstration.
"""

from __future__ import annotations

import asyncio
import logging
import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from app.core.database import AsyncSessionLocal, Base, engine
from app.models.community import Community, CommunityMember, CommunityMemberRoleEnum, CommunityTypeEnum
from app.models.journey import Journey, JourneyStatusEnum
from app.models.user import GenderEnum, User, VehicleCategoryEnum
from app.services.matching_service import MatchingService

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("seed_pune")

# Real coordinates across key Pune commute corridors
LOCATIONS = {
    "wakad_chowk": {"name": "Wakad Chowk, Pune", "lat": 18.5987, "lng": 73.7634},
    "wakad_bridge": {"name": "Wakad Bridge / Datta Mandir, Pune", "lat": 18.6010, "lng": 73.7650},
    "hinjewadi_ph1": {"name": "Hinjewadi Phase 1 (Wipro Circle), Pune", "lat": 18.5913, "lng": 73.7389},
    "hinjewadi_ph2": {"name": "Hinjewadi Phase 2 (Infosys Circle), Pune", "lat": 18.5832, "lng": 73.7123},
    "hinjewadi_ph3": {"name": "Hinjewadi Phase 3 (Megapolis), Pune", "lat": 18.5750, "lng": 73.6890},
    "baner_high_st": {"name": "Baner High Street, Pune", "lat": 18.5590, "lng": 73.7780},
    "kharadi_eon": {"name": "Kharadi EON Free Zone, Pune", "lat": 18.5520, "lng": 73.9510},
    "viman_nagar": {"name": "Viman Nagar Phoenix Mall, Pune", "lat": 18.5670, "lng": 73.9140},
}

SAMPLE_USERS = [
    {
        "firebase_uid": "pune_user_1",
        "phone": "+919820011001",
        "name": "Rahul Sharma",
        "email": "rahul.sharma@tcs.com",
        "gender": GenderEnum.male,
        "avg_rating": 4.9,
        "total_rides": 42,
        "is_verified": True,
        "preferred_vehicle": VehicleCategoryEnum.cab,
    },
    {
        "firebase_uid": "pune_user_2",
        "phone": "+919820011002",
        "name": "Pooja Kulkarni",
        "email": "pooja.k@infosys.com",
        "gender": GenderEnum.female,
        "avg_rating": 4.85,
        "total_rides": 28,
        "is_verified": True,
        "preferred_vehicle": VehicleCategoryEnum.auto,
    },
    {
        "firebase_uid": "pune_user_3",
        "phone": "+919820011003",
        "name": "Amit Patil",
        "email": "amit.patil@wipro.com",
        "gender": GenderEnum.male,
        "avg_rating": 4.75,
        "total_rides": 19,
        "is_verified": True,
        "preferred_vehicle": VehicleCategoryEnum.bike,
    },
    {
        "firebase_uid": "pune_user_4",
        "phone": "+919820011004",
        "name": "Sneha Joshi",
        "email": "sneha.j@cognizant.com",
        "gender": GenderEnum.female,
        "avg_rating": 4.92,
        "total_rides": 35,
        "is_verified": True,
        "preferred_vehicle": VehicleCategoryEnum.cab,
    },
    {
        "firebase_uid": "pune_user_5",
        "phone": "+919820011005",
        "name": "Vikram More",
        "email": "vikram.more@techm.com",
        "gender": GenderEnum.male,
        "avg_rating": 4.65,
        "total_rides": 14,
        "is_verified": False,
        "preferred_vehicle": VehicleCategoryEnum.auto,
    },
]


async def seed():
    """Execute seeding."""
    logger.info("Initializing database tables for seed...")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as db:
        logger.info("Seeding users...")
        created_users = []
        for udata in SAMPLE_USERS:
            res = await db.execute(select(User).where(User.firebase_uid == udata["firebase_uid"]))
            existing = res.scalar_one_or_none()
            if not existing:
                u = User(
                    id=uuid.uuid4(),
                    firebase_uid=udata["firebase_uid"],
                    phone=udata["phone"],
                    name=udata["name"],
                    email=udata["email"],
                    gender=udata["gender"],
                    avg_rating=udata["avg_rating"],
                    total_rides=udata["total_rides"],
                    is_verified=udata["is_verified"],
                    preferred_vehicle=udata["preferred_vehicle"],
                    total_savings_inr=float(udata["total_rides"] * 110.0),
                )
                db.add(u)
                created_users.append(u)
            else:
                created_users.append(existing)

        await db.commit()
        for u in created_users:
            await db.refresh(u)

        now = datetime.now(timezone.utc)
        logger.info("Seeding active journeys along Wakad - Hinjewadi corridor...")

        # Journey 1: Rahul (Wakad Chowk -> Hinjewadi Phase 1) - Cab
        j1 = Journey(
            id=uuid.uuid4(),
            user_id=created_users[0].id,
            pickup_address=LOCATIONS["wakad_chowk"]["name"],
            pickup_lat=LOCATIONS["wakad_chowk"]["lat"],
            pickup_lng=LOCATIONS["wakad_chowk"]["lng"],
            pickup_point=f"POINT({LOCATIONS['wakad_chowk']['lng']} {LOCATIONS['wakad_chowk']['lat']})",
            destination_address=LOCATIONS["hinjewadi_ph1"]["name"],
            destination_lat=LOCATIONS["hinjewadi_ph1"]["lat"],
            destination_lng=LOCATIONS["hinjewadi_ph1"]["lng"],
            destination_point=f"POINT({LOCATIONS['hinjewadi_ph1']['lng']} {LOCATIONS['hinjewadi_ph1']['lat']})",
            route_distance_km=7.5,
            route_duration_min=18.0,
            vehicle_category=VehicleCategoryEnum.cab,
            seats_available=2,
            departure_time=now + timedelta(minutes=15),
            flexible_minutes=15,
            status=JourneyStatusEnum.pending,
        )

        # Journey 2: Sneha (Wakad Bridge -> Hinjewadi Phase 1 / Quadron) - Cab (High compatibility with J1!)
        j2 = Journey(
            id=uuid.uuid4(),
            user_id=created_users[3].id,
            pickup_address=LOCATIONS["wakad_bridge"]["name"],
            pickup_lat=LOCATIONS["wakad_bridge"]["lat"],
            pickup_lng=LOCATIONS["wakad_bridge"]["lng"],
            pickup_point=f"POINT({LOCATIONS['wakad_bridge']['lng']} {LOCATIONS['wakad_bridge']['lat']})",
            destination_address="Hinjewadi Phase 1 (Quadron), Pune",
            destination_lat=18.5890,
            destination_lng=73.7350,
            destination_point="POINT(73.7350 18.5890)",
            route_distance_km=7.8,
            route_duration_min=19.0,
            vehicle_category=VehicleCategoryEnum.cab,
            seats_available=2,
            departure_time=now + timedelta(minutes=20),
            flexible_minutes=15,
            status=JourneyStatusEnum.pending,
        )

        # Journey 3: Pooja (Wakad Bridge -> Hinjewadi Phase 1) - Auto
        j3 = Journey(
            id=uuid.uuid4(),
            user_id=created_users[1].id,
            pickup_address=LOCATIONS["wakad_bridge"]["name"],
            pickup_lat=LOCATIONS["wakad_bridge"]["lat"],
            pickup_lng=LOCATIONS["wakad_bridge"]["lng"],
            pickup_point=f"POINT({LOCATIONS['wakad_bridge']['lng']} {LOCATIONS['wakad_bridge']['lat']})",
            destination_address=LOCATIONS["hinjewadi_ph1"]["name"],
            destination_lat=LOCATIONS["hinjewadi_ph1"]["lat"],
            destination_lng=LOCATIONS["hinjewadi_ph1"]["lng"],
            destination_point=f"POINT({LOCATIONS['hinjewadi_ph1']['lng']} {LOCATIONS['hinjewadi_ph1']['lat']})",
            route_distance_km=7.2,
            route_duration_min=17.0,
            vehicle_category=VehicleCategoryEnum.auto,
            seats_available=1,
            departure_time=now + timedelta(minutes=25),
            flexible_minutes=10,
            status=JourneyStatusEnum.pending,
        )

        # Journey 4: Vikram (Wakad Chowk -> Hinjewadi Phase 1) - Auto (Matches with Pooja!)
        j4 = Journey(
            id=uuid.uuid4(),
            user_id=created_users[4].id,
            pickup_address=LOCATIONS["wakad_chowk"]["name"],
            pickup_lat=LOCATIONS["wakad_chowk"]["lat"],
            pickup_lng=LOCATIONS["wakad_chowk"]["lng"],
            pickup_point=f"POINT({LOCATIONS['wakad_chowk']['lng']} {LOCATIONS['wakad_chowk']['lat']})",
            destination_address=LOCATIONS["hinjewadi_ph1"]["name"],
            destination_lat=LOCATIONS["hinjewadi_ph1"]["lat"],
            destination_lng=LOCATIONS["hinjewadi_ph1"]["lng"],
            destination_point=f"POINT({LOCATIONS['hinjewadi_ph1']['lng']} {LOCATIONS['hinjewadi_ph1']['lat']})",
            route_distance_km=7.5,
            route_duration_min=18.0,
            vehicle_category=VehicleCategoryEnum.auto,
            seats_available=1,
            departure_time=now + timedelta(minutes=28),
            flexible_minutes=15,
            status=JourneyStatusEnum.pending,
        )

        db.add_all([j1, j2, j3, j4])
        await db.commit()

        # Seed Communities
        c1 = Community(
            name="Rajiv Gandhi Infotech Park - Hinjewadi",
            description="Verified tech corridor community for IT employees across Phase 1, 2, and 3.",
            community_type=CommunityTypeEnum.corporate,
            is_public=True,
            member_count=3,
        )
        c2 = Community(
            name="EON Free Zone - Kharadi",
            description="East Pune corporate commute network connecting Viman Nagar, Kharadi & Magarpatta.",
            community_type=CommunityTypeEnum.corporate,
            is_public=True,
            member_count=1,
        )
        c3 = Community(
            name="COEP & SPPU Students Network",
            description="Student ride sharing network for College of Engineering Pune & Savitribai Phule Pune University.",
            community_type=CommunityTypeEnum.educational,
            is_public=True,
            member_count=1,
        )
        db.add_all([c1, c2, c3])
        await db.commit()

        # Run matching engine on seeded journeys
        logger.info("Computing initial matching pairs...")
        matches_j1 = await MatchingService.find_matches_for_journey(db, j1.id, persist=True)
        matches_j3 = await MatchingService.find_matches_for_journey(db, j3.id, persist=True)

        logger.info("✅ Pune Corridor Seeding Complete!")
        logger.info("  - Created 5 Verified Users")
        logger.info("  - Created 4 Active Journeys")
        logger.info("  - Generated %d Matches for Cab Corridor (J1-J2)", len(matches_j1))
        logger.info("  - Generated %d Matches for Auto Corridor (J3-J4)", len(matches_j3))


if __name__ == "__main__":
    asyncio.run(seed())
