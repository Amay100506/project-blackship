"""Test suite validating open-source mobility engines: OSRM, Valhalla, GraphHopper, and MOTIS."""

import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app
from app.core.open_source_mobility.orchestrator import mobility_orchestrator
from app.core.open_source_mobility.osrm_engine import OSRMEngine
from app.core.open_source_mobility.valhalla_engine import ValhallaEngine
from app.core.open_source_mobility.graphhopper_engine import GraphHopperEngine
from app.core.open_source_mobility.motis_engine import MOTISEngine


@pytest.mark.asyncio
async def test_open_source_engines_enumeration():
    """Verify all mobility engines (Ola Maps, OSRM, Valhalla, GraphHopper, MOTIS) are registered."""
    statuses = mobility_orchestrator.get_engines_status()
    assert len(statuses) >= 4

    engine_ids = {e["id"] for e in statuses}
    assert "ola_maps" in engine_ids
    assert "osrm" in engine_ids
    assert "valhalla" in engine_ids
    assert "graphhopper" in engine_ids
    assert "motis" in engine_ids

    # Check documentation links
    github_links = [e["github"] for e in statuses]
    assert "https://maps.olakrutrim.com" in github_links
    assert "https://github.com/Project-OSRM/osrm-backend" in github_links
    assert "https://github.com/valhalla/valhalla" in github_links
    assert "https://github.com/graphhopper/graphhopper" in github_links
    assert "https://github.com/motis-project/motis" in github_links


@pytest.mark.asyncio
async def test_motis_intermodal_itinerary():
    """Verify MOTIS intermodal routing combines First-Mile Shared Pool with Metro Transit."""
    origin_lat, origin_lng = 18.595, 73.755  # Wakad
    dest_lat, dest_lng = 18.580, 73.715      # Hinjewadi Phase 2

    itinerary = await MOTISEngine.get_intermodal_itinerary(
        origin_lat=origin_lat,
        origin_lng=origin_lng,
        dest_lat=dest_lat,
        dest_lng=dest_lng,
        city="Pune",
    )

    assert itinerary["engine"] == "motis"
    assert "Intermodal" in itinerary["itinerary_type"]
    assert itinerary["total_distance_km"] > 0
    assert len(itinerary["legs"]) >= 3

    # Check legs: shared_ride, rapid_transit, walk
    modes = [l["mode"] for l in itinerary["legs"]]
    assert "shared_ride" in modes
    assert "rapid_transit" in modes
    assert "walk" in modes

    # Verify massive cost savings over solo cab
    fare = itinerary["fare"]
    assert fare["intermodal_total_inr"] < fare["solo_cab_inr"]
    assert fare["savings_inr"] > 0
    assert fare["savings_pct"] >= 50


@pytest.mark.asyncio
async def test_orchestrator_route_fallback_chain():
    """Verify orchestrator returns valid route geometry across the open source fallback chain."""
    route = await mobility_orchestrator.get_route(
        origin_lat=18.595,
        origin_lng=73.755,
        dest_lat=18.580,
        dest_lng=73.715,
        vehicle_category="cab",
    )

    assert route["distance_km"] > 0
    assert route["duration_minutes"] > 0
    assert "overview_polyline" in route
    assert len(route["overview_polyline"]) > 0


@pytest.mark.asyncio
async def test_mobility_api_endpoints():
    """Verify FastAPI /api/v1/mobility/ endpoints."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Engines listing
        res_engines = await client.get("/api/v1/mobility/engines")
        assert res_engines.status_code == 200
        data_engines = res_engines.json()
        assert len(data_engines["engines"]) >= 4

        # 2. Ola Maps Places Autocomplete
        res_places = await client.get("/api/v1/mobility/places/autocomplete?input=Infosys")
        assert res_places.status_code == 200
        data_places = res_places.json()
        assert data_places["status"] == "success"
        assert "results" in data_places

        # 3. Ola Maps Client Config
        res_cfg = await client.get("/api/v1/mobility/ola-maps/config")
        assert res_cfg.status_code == 200
        data_cfg = res_cfg.json()
        assert data_cfg["enabled"] is True
        assert "style_light" in data_cfg

        # 4. Intermodal commute planning (MOTIS)
        res_intermodal = await client.post(
            "/api/v1/mobility/intermodal",
            json={
                "origin_lat": 18.595,
                "origin_lng": 73.755,
                "dest_lat": 18.580,
                "dest_lng": 73.715,
                "city": "Pune",
            },
        )
        assert res_intermodal.status_code == 200
        data_intermodal = res_intermodal.json()
        assert data_intermodal["engine"] == "motis"
        assert "legs" in data_intermodal
        assert data_intermodal["fare"]["savings_pct"] >= 50

        # 3. Isochrone catchment zones (Valhalla)
        res_iso = await client.post(
            "/api/v1/mobility/isochrone",
            json={
                "lat": 18.595,
                "lng": 73.755,
                "time_minutes": [5, 10, 15],
                "vehicle": "auto",
            },
        )
        assert res_iso.status_code == 200
        data_iso = res_iso.json()
        assert "features" in data_iso
