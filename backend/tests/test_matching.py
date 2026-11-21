"""Test suite for Black Ship 5-factor matching algorithm."""

import uuid
from datetime import datetime, timedelta, timezone

import pytest

from app.models.journey import Journey, JourneyStatusEnum
from app.models.user import VehicleCategoryEnum
from app.services.matching_service import (
    calculate_solo_fare,
    evaluate_journey_pair,
)
from app.utils.geo import haversine, estimate_detour_minutes


def test_haversine_distance():
    # Pune Station (18.5284, 73.8744) to Hinjewadi Phase 1 (18.5913, 73.7389)
    # Direct distance ~ 16 km
    dist = haversine(18.5284, 73.8744, 18.5913, 73.7389)
    assert 14.0 < dist < 18.0


def test_detour_estimation():
    detour = estimate_detour_minutes(pickup_dist_km=1.0, destination_dist_km=1.0)
    # 2 km at 25 km/h = 4.8 min + 3 min delay = ~7.8 min
    assert 6.0 < detour < 10.0


def test_solo_fare_calculation():
    fare_bike = calculate_solo_fare("bike", 10.0)
    assert fare_bike == 25.0 + 8.0 * 10.0  # 105 INR

    fare_cab = calculate_solo_fare("cab", 10.0)
    assert fare_cab == 60.0 + 20.0 * 10.0  # 260 INR


def test_evaluate_journey_pair_compatible():
    now = datetime.now(timezone.utc)
    user_a = uuid.uuid4()
    user_b = uuid.uuid4()

    # Journey A: Wakad to Hinjewadi Phase 2
    journey_a = Journey(
        id=uuid.uuid4(),
        user_id=user_a,
        pickup_lat=18.5987,
        pickup_lng=73.7634,
        destination_lat=18.5832,
        destination_lng=73.7123,
        route_distance_km=7.5,
        route_duration_min=18.0,
        vehicle_category=VehicleCategoryEnum.cab,
        seats_available=2,
        departure_time=now + timedelta(minutes=15),
        flexible_minutes=10,
        status=JourneyStatusEnum.pending,
    )

    # Journey B: 400m from A pickup, 500m from A destination, departing 5 mins later
    journey_b = Journey(
        id=uuid.uuid4(),
        user_id=user_b,
        pickup_lat=18.6010,
        pickup_lng=73.7650,
        destination_lat=18.5810,
        destination_lng=73.7100,
        route_distance_km=7.8,
        route_duration_min=19.0,
        vehicle_category=VehicleCategoryEnum.cab,
        seats_available=2,
        departure_time=now + timedelta(minutes=20),
        flexible_minutes=10,
        status=JourneyStatusEnum.pending,
    )

    eval_result = evaluate_journey_pair(journey_a, journey_b)
    assert eval_result.is_match is True
    assert eval_result.match_score >= 60.0
    assert eval_result.pickup_distance_km <= 1.5
    assert eval_result.destination_distance_km <= 2.0
    assert eval_result.score_pickup > 70.0


def test_evaluate_journey_pair_vehicle_mismatch():
    now = datetime.now(timezone.utc)
    journey_a = Journey(
        id=uuid.uuid4(),
        user_id=uuid.uuid4(),
        pickup_lat=18.5987,
        pickup_lng=73.7634,
        destination_lat=18.5832,
        destination_lng=73.7123,
        vehicle_category=VehicleCategoryEnum.bike,
        seats_available=1,
        departure_time=now,
        flexible_minutes=10,
        status=JourneyStatusEnum.pending,
    )
    journey_b = Journey(
        id=uuid.uuid4(),
        user_id=uuid.uuid4(),
        pickup_lat=18.5987,
        pickup_lng=73.7634,
        destination_lat=18.5832,
        destination_lng=73.7123,
        vehicle_category=VehicleCategoryEnum.cab,  # mismatch!
        seats_available=2,
        departure_time=now,
        flexible_minutes=10,
        status=JourneyStatusEnum.pending,
    )
    eval_result = evaluate_journey_pair(journey_a, journey_b)
    assert eval_result.is_match is False
    assert "Vehicle category mismatch" in eval_result.rejection_reason
