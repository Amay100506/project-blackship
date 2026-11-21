"""Automated verification suite for the expanded open-source technology ecosystem:

1. Prometheus / OpenMetrics scraping endpoint (/metrics).
2. Kubernetes readiness & liveness probes (/healthz, /readyz).
3. Open-source GPS Map Matching & road network snapping (OSRM / Shapely).
4. Isochrone reachable zone polygon generation.
5. Background maintenance scheduler & metrics aggregation.
"""

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from datetime import datetime, timedelta, timezone

from app.main import app
from app.core.database import Base, engine, AsyncSessionLocal
from app.core.metrics import metrics
from app.models.journey import Journey, JourneyStatusEnum
from app.models.user import User, VehicleCategoryEnum
from app.utils.maps import (
    get_isochrone_polygon,
    match_gps_trace_to_network,
    snap_point_to_corridor,
)
from app.utils.geo import encode_polyline
from app.workers.scheduler import cleanup_expired_journeys, refresh_platform_metrics


@pytest_asyncio.fixture(autouse=True)
async def setup_test_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest.mark.asyncio
async def test_prometheus_metrics_exposition():
    """Verify that /metrics outputs standard Prometheus-compliant text format."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Trigger an endpoint to generate request metrics
        resp = await client.get("/health")
        assert resp.status_code == 200

        # Query metrics endpoint
        metrics_resp = await client.get("/metrics")
        assert metrics_resp.status_code == 200
        assert "text/plain" in metrics_resp.headers["content-type"]
        text = metrics_resp.text

        # Verify standard Prometheus markers
        assert "# HELP blackship_http_requests_total" in text
        assert "# TYPE blackship_http_requests_total counter"
        assert "blackship_http_requests_total" in text
        assert "# HELP blackship_matching_computations_total" in text
        assert "# HELP blackship_http_request_duration_seconds" in text


@pytest.mark.asyncio
async def test_kubernetes_probes():
    """Verify /healthz and /readyz endpoints return healthy status for orchestration."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        healthz = await client.get("/healthz")
        assert healthz.status_code == 200
        assert healthz.json()["status"] == "ok"

        readyz = await client.get("/readyz")
        assert readyz.status_code == 200
        data = readyz.json()
        assert data["ready"] is True
        assert "routing_engine" in data


@pytest.mark.asyncio
async def test_gps_map_matching_and_corridor_snapping():
    """Verify open-source road network snapping and perpendicular cross-track calculation."""
    # Wakad to Hinjewadi corridor coordinates
    raw_gps_trace = [
        (18.5987, 73.7684),
        (18.5950, 73.7550),
        (18.5912, 73.7389),
    ]
    # Test trace map matching
    match_result = await match_gps_trace_to_network(raw_gps_trace)
    assert "snapped_coordinates" in match_result
    assert len(match_result["snapped_coordinates"]) == len(raw_gps_trace)
    assert match_result["confidence"] > 0.0

    # Test point-to-corridor snapping
    route_polyline = encode_polyline(raw_gps_trace)
    commuter_lat, commuter_lng = 18.5952, 73.7552  # ~25m off route

    snap_result = snap_point_to_corridor(commuter_lat, commuter_lng, route_polyline)
    assert "snapped_lat" in snap_result
    assert "cross_track_distance_meters" in snap_result
    assert snap_result["cross_track_distance_meters"] < 100.0  # within 100 meters
    assert snap_result["on_corridor"] is True


@pytest.mark.asyncio
async def test_isochrone_polygon_generation():
    """Verify GeoJSON polygon generation for reachability zones."""
    lat, lng = 18.5987, 73.7684  # Wakad
    polygon_geojson = get_isochrone_polygon(lat, lng, radius_km=2.5)

    assert polygon_geojson["type"] == "Feature"
    assert polygon_geojson["geometry"]["type"] == "Polygon"
    coords = polygon_geojson["geometry"]["coordinates"][0]
    assert len(coords) > 20
    assert coords[0] == coords[-1]  # Closed ring


@pytest.mark.asyncio
async def test_scheduler_lifecycle():
    """Verify the scheduler archives stale journeys and updates Prometheus gauges."""
    async with AsyncSessionLocal() as db:
        user = User(
            firebase_uid="sched_user_test",
            phone="+919888877777",
            name="Scheduler Test Commuter",
            preferred_vehicle=VehicleCategoryEnum.car,
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)

        # Create expired journey (departure time 2 hours ago)
        expired_journey = Journey(
            user_id=user.id,
            pickup_address="Wakad, Pune",
            pickup_lat=18.5987,
            pickup_lng=73.7684,
            pickup_point="POINT(73.7684 18.5987)",
            destination_address="Hinjewadi, Pune",
            destination_lat=18.5912,
            destination_lng=73.7389,
            destination_point="POINT(73.7389 18.5912)",
            route_geometry="LINESTRING(73.7684 18.5987, 73.7389 18.5912)",
            route_distance_km=8.5,
            route_duration_min=22.0,
            departure_time=datetime.now(timezone.utc) - timedelta(hours=2),
            flexible_minutes=15,
            vehicle_category=VehicleCategoryEnum.car,
            seats_available=2,
            status=JourneyStatusEnum.pending,
        )
        db.add(expired_journey)
        await db.commit()

        # Run scheduler cleanup
        cleaned_count = await cleanup_expired_journeys(db)
        assert cleaned_count == 1

        # Check journey transitioned to cancelled
        await db.refresh(expired_journey)
        assert expired_journey.status == JourneyStatusEnum.cancelled

        # Refresh platform metrics gauge
        await refresh_platform_metrics(db)
        assert "blackship_active_journeys_count" in metrics._gauges
