"""Tests for Ola Maps Enterprise Integration."""

import pytest
from app.services.ola_maps_service import ola_maps_service
from app.core.open_source_mobility.ola_maps_engine import OlaMapsEngine
from app.core.open_source_mobility.orchestrator import mobility_orchestrator


@pytest.mark.asyncio
async def test_ola_maps_oauth_token():
    """Verify OAuth 2.0 token generation using client credentials."""
    token = await ola_maps_service.get_access_token()
    assert token is not None
    assert len(token) > 20


@pytest.mark.asyncio
async def test_ola_maps_directions():
    """Verify live Ola Maps routing between Wakad and Hinjewadi."""
    origin_lat, origin_lng = 18.5913, 73.7389
    dest_lat, dest_lng = 18.5987, 73.7178

    route = await ola_maps_service.get_directions(origin_lat, origin_lng, dest_lat, dest_lng)
    assert route is not None
    assert route["engine"] == "ola_maps"
    assert route["distance_km"] > 0
    assert route["duration_minutes"] > 0
    assert len(route["polyline"]) > 0
    assert isinstance(route["maneuvers"], list)


@pytest.mark.asyncio
async def test_ola_maps_engine_orchestration():
    """Verify OlaMapsEngine integrates with master mobility orchestrator."""
    route = await OlaMapsEngine.get_route(
        origin_lat=18.5913,
        origin_lng=73.7389,
        dest_lat=18.5987,
        dest_lng=73.7178,
        vehicle_category="cab",
    )
    assert route is not None
    assert route["engine"] == "ola_maps"


@pytest.mark.asyncio
async def test_ola_maps_places_autocomplete():
    """Verify Ola Maps places autocomplete suggestions for Indian landmarks."""
    results = await ola_maps_service.autocomplete("Infosys Pune")
    assert isinstance(results, list)
    assert len(results) > 0
    first = results[0]
    assert "description" in first
    assert "main_text" in first


@pytest.mark.asyncio
async def test_ola_maps_reverse_geocode():
    """Verify Ola Maps reverse geocoding translates coordinates to Indian street address."""
    result = await ola_maps_service.reverse_geocode(lat=18.5913, lng=73.7389)
    assert result is not None
    assert "formatted_address" in result
    assert "Hinjawadi" in result["formatted_address"] or "Pune" in result["formatted_address"]
