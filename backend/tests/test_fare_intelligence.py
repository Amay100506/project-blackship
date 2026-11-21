"""Tests for Smart Fare Intelligence multi-provider routing and quote engine."""

import pytest
from httpx import AsyncClient, ASGITransport

from app.main import app
from app.core.providers.rate_card import CityRateCardEngine
from app.core.providers.manager import fare_intelligence_manager
from app.schemas.schemas import FareIntelligenceRequest


@pytest.mark.asyncio
async def test_city_rate_cards():
    """Verify city rate cards return valid base fares and per km rates."""
    pune_card = CityRateCardEngine.get_rate_card("pune")
    assert "auto" in pune_card
    assert pune_card["auto"]["base_fare"] == 25.0

    blr_card = CityRateCardEngine.get_rate_card("bengaluru")
    assert blr_card["auto"]["base_fare"] == 30.0

    # Calculate 10 km Pune Cab
    min_fare, max_fare = CityRateCardEngine.calculate_indicative_fare("cab_mini", 10.0, 25, "pune")
    assert min_fare > 100.0
    assert max_fare >= min_fare


@pytest.mark.asyncio
async def test_fare_intelligence_quotes_endpoint():
    """Test POST /api/v1/fare-intelligence/quotes endpoint."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        payload = {
            "pickup_lat": 18.595,
            "pickup_lng": 73.755,
            "pickup_address": "Wakad Bridge, Pune",
            "dropoff_lat": 18.580,
            "dropoff_lng": 73.715,
            "dropoff_address": "Infosys Phase 2, Hinjewadi, Pune",
            "city": "Pune",
        }
        res = await client.post("/api/v1/fare-intelligence/quotes", json=payload)
        assert res.status_code == 200
        data = res.json()

        assert data["city"] == "Pune"
        assert data["route_distance_km"] > 0
        assert data["route_duration_minutes"] > 0
        assert len(data["quotes"]) > 0

        # Verify providers present
        provider_ids = {q["provider_id"] for q in data["quotes"]}
        assert "uber" in provider_ids
        assert "ola" in provider_ids
        assert "rapido" in provider_ids

        # Verify categories present
        categories = {q["vehicle_category"] for q in data["quotes"]}
        assert "bike" in categories
        assert "auto" in categories
        assert "cab" in categories

        # Verify honest labelling: unconfigured partner APIs must label quotes as indicative
        for q in data["quotes"]:
            assert q["is_verified_quote"] is False
            assert q["data_source"] == "indicative_city_rate_card"
            assert "Indicative estimate" in q["disclaimer"]

        # Verify Smart Savings Calculator
        shared = data["white_ship_shared"]
        assert shared["solo_market_benchmark"] > shared["shared_fare_per_person"]
        assert shared["potential_savings_inr"] > 0
        assert shared["potential_savings_pct"] > 40.0


@pytest.mark.asyncio
async def test_provider_statuses_endpoint():
    """Test GET /api/v1/fare-intelligence/providers returns honest status."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.get("/api/v1/fare-intelligence/providers")
        assert res.status_code == 200
        statuses = res.json()
        assert len(statuses) >= 3

        provider_map = {s["provider_id"]: s for s in statuses}
        assert "uber" in provider_map
        assert "ola" in provider_map
        assert "rapido" in provider_map

        # Uber and Rapido are in indicative mode, Ola has API key configured
        assert provider_map["uber"]["is_available"] is False
        assert provider_map["rapido"]["is_available"] is False
        assert provider_map["ola"]["is_available"] is True
        assert provider_map["ola"]["auth_mode"] == "api_key"


@pytest.mark.asyncio
async def test_caching_and_rate_limiting():
    """Test quote caching and sliding window rate limiter."""
    req = FareIntelligenceRequest(
        pickup_lat=18.595,
        pickup_lng=73.755,
        pickup_address="Wakad",
        dropoff_lat=18.580,
        dropoff_lng=73.715,
        dropoff_address="Hinjewadi",
        city="Pune",
    )

    # Initial call
    res1 = await fare_intelligence_manager.get_fare_intelligence(req, client_id="test_client_1")
    # Cached call
    res2 = await fare_intelligence_manager.get_fare_intelligence(req, client_id="test_client_1")

    assert res1.route_distance_km == res2.route_distance_km
    assert len(res1.quotes) == len(res2.quotes)

    # Rate limiting test
    client_id = "test_rate_limited_client"
    for _ in range(fare_intelligence_manager.rate_limit_per_minute):
        assert fare_intelligence_manager.check_rate_limit(client_id) is True
    # Next call should be blocked
    assert fare_intelligence_manager.check_rate_limit(client_id) is False
