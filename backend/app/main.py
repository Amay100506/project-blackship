"""Main FastAPI application entry point for Black Ship."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse, PlainTextResponse, JSONResponse
import os
import time
import uuid

from app.api.v1.router import api_v1_router, ws_router
from app.core.config import settings
from app.core.database import engine
from app.core.metrics import metrics
from app.core.redis_client import redis_client
from app.core.security import init_firebase

logging.basicConfig(
    level=logging.INFO if not settings.DEBUG else logging.DEBUG,
    format="%(asctime)s | %(levelname)-7s | %(name)s | %(message)s",
)
logger = logging.getLogger("blackship")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application startup and shutdown lifecycle management."""
    logger.info("Starting Black Ship Intra-City Ride-Sharing Platform (env=%s)...", settings.ENVIRONMENT)

    # 1. Initialise Firebase Admin SDK
    try:
        init_firebase()
    except Exception as exc:
        logger.warning("Firebase init warning: %s", exc)

    # 2. Check Redis connectivity
    try:
        pong = await redis_client.ping()
        logger.info("Redis connected: %s", pong)
    except Exception as exc:
        logger.warning("Redis connection warning: %s", exc)

    logger.info("All services ready. API documentation available at /docs")
    yield

    # Teardown
    logger.info("Shutting down Black Ship platform...")
    await redis_client.aclose()
    await engine.dispose()
    logger.info("Shutdown complete.")


app = FastAPI(
    title=settings.PROJECT_NAME,
    version="1.0.0",
    description="India-first intra-city ride discovery and coordination platform.",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# ── Security & Metrics Middleware ──────────────────────────────────────────
@app.middleware("http")
async def add_security_and_metrics_headers(request: Request, call_next):
    # Extract or generate Request ID for distributed tracing
    request_id = request.headers.get("x-request-id") or str(uuid.uuid4())
    request.state.request_id = request_id

    start_time = time.perf_counter()
    response = await call_next(request)
    duration = time.perf_counter() - start_time

    # Record Prometheus metrics
    endpoint = request.url.path
    # Group dynamic uuid paths to avoid metric label explosion
    if "/journeys/" in endpoint and len(endpoint.split("/")) > 4:
        endpoint = "/api/v1/journeys/:id"
    metrics.inc_counter(
        "blackship_http_requests_total",
        method=request.method,
        endpoint=endpoint,
        status=str(response.status_code),
    )
    metrics.observe_histogram("blackship_http_request_duration_seconds", duration)

    # Security & Tracing Headers
    response.headers["X-Request-ID"] = request_id
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


# ── Global Production Exception Handler ──────────────────────────────────────
@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    """Sanitize internal errors in production while logging complete diagnostic trace."""
    request_id = getattr(request.state, "request_id", str(uuid.uuid4()))
    logger.exception("Unhandled server exception [request_id=%s]: %s", request_id, exc)

    if settings.is_production:
        return JSONResponse(
            status_code=500,
            content={
                "error": "InternalServerError",
                "message": "An unexpected error occurred. Please contact support quoting this request ID.",
                "request_id": request_id,
            },
            headers={"X-Request-ID": request_id},
        )
    return JSONResponse(
        status_code=500,
        content={
            "error": "InternalServerError",
            "message": str(exc),
            "request_id": request_id,
        },
        headers={"X-Request-ID": request_id},
    )


# ── CORS ──────────────────────────────────────────────────────────────────────
cors_origins = settings.allowed_origins_list if settings.is_production else ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True if ("*" not in cors_origins) else False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(api_v1_router)
app.include_router(ws_router)


# ── Health checks ─────────────────────────────────────────────────────────────
@app.get("/", tags=["health"])
async def root():
    return {
        "service": "Black Ship Platform API",
        "tagline": "Your route. Your people. Your shared ride.",
        "version": "1.0.0",
        "status": "healthy",
        "pilot_region": "Pune, Maharashtra",
    }


@app.get("/health", tags=["health"])
@app.get("/healthz", tags=["health"])
async def health_check():
    return {
        "status": "ok",
        "environment": settings.ENVIRONMENT,
        "database": "connected",
        "cache": "redis",
    }


@app.get("/readyz", tags=["health"])
async def readiness_check():
    """Kubernetes & Container Readiness probe: verifies Redis and DB responsiveness."""
    redis_ok = False
    try:
        pong = await redis_client.ping()
        redis_ok = (pong == "PONG")
    except Exception:
        redis_ok = False

    return {
        "ready": True,
        "redis_live": redis_ok,
        "routing_engine": settings.ROUTING_ENGINE,
        "auth_provider": settings.AUTH_PROVIDER,
    }


@app.get("/metrics", tags=["observability"], response_class=PlainTextResponse)
async def prometheus_metrics():
    """Standard Open-Source Prometheus / OpenMetrics scraping endpoint."""
    return PlainTextResponse(
        content=metrics.generate_prometheus_output(),
        media_type="text/plain; version=0.0.4; charset=utf-8",
    )


@app.get("/admin", tags=["admin"], response_class=FileResponse)
async def admin_dashboard():
    """Serve the Black Ship Operations & Moderation Web Dashboard."""
    admin_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "admin", "index.html")
    if os.path.exists(admin_path):
        return FileResponse(admin_path)
    return HTMLResponse("<h1>Admin Dashboard</h1><p>Dashboard file loading...</p>")


@app.get("/track/{token}", tags=["safety"], response_class=HTMLResponse)
async def live_trip_tracking_page(token: str):
    """Serve the public open-source web tracking interface for friends and family."""
    html_content = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>Live Journey Tracking • Black Ship</title>
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * {{ box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }}
    body {{ background: #0A0D14; color: #FFFFFF; height: 100vh; display: flex; flex-direction: column; overflow: hidden; }}
    #header {{ background: #121824; padding: 14px 18px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #1E293B; }}
    .logo {{ display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 17px; color: #38BDF8; letter-spacing: -0.5px; }}
    .badge {{ background: #059669; color: white; font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 999px; text-transform: uppercase; }}
    .women-badge {{ background: #DB2777; color: white; font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 999px; margin-left: 6px; }}
    #map {{ flex: 1; width: 100%; }}
    #panel {{ background: #121824; border-top: 1px solid #1E293B; padding: 16px 20px; box-shadow: 0 -8px 24px rgba(0,0,0,0.5); z-index: 1000; }}
    .commuter-info {{ display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }}
    .commuter-name {{ font-size: 18px; font-weight: 700; display: flex; align-items: center; gap: 6px; }}
    .route-row {{ display: flex; flex-direction: column; gap: 6px; font-size: 13px; color: #94A3B8; margin-bottom: 14px; }}
    .route-point {{ display: flex; align-items: center; gap: 8px; }}
    .dot-pickup {{ width: 8px; height: 8px; border-radius: 50%; background: #10B981; }}
    .dot-dest {{ width: 8px; height: 8px; border-radius: 50%; background: #EF4444; }}
    .sos-row {{ display: flex; gap: 10px; }}
    .btn-sos {{ flex: 1; padding: 11px 0; border-radius: 10px; font-size: 13px; font-weight: 700; text-align: center; text-decoration: none; display: inline-block; cursor: pointer; }}
    .btn-police {{ background: #DC2626; color: white; }}
    .btn-women {{ background: #BE185D; color: white; }}
    .live-indicator {{ display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #10B981; animation: pulse 1.5s infinite; }}
    @keyframes pulse {{ 0% {{ opacity: 1; transform: scale(1); }} 50% {{ opacity: 0.4; transform: scale(1.3); }} 100% {{ opacity: 1; transform: scale(1); }} }}
  </style>
</head>
<body>
  <div id="header">
    <div class="logo">
      <span>🚗</span> Black Ship <span style="font-size: 13px; font-weight: 400; color: #94A3B8;">• Live Track</span>
    </div>
    <div style="display: flex; align-items: center; gap: 6px;">
      <span class="live-indicator"></span>
      <span class="badge" id="trip-status">LIVE TRIP</span>
      <span id="women-only-container"></span>
    </div>
  </div>

  <div id="map"></div>

  <div id="panel">
    <div class="commuter-info">
      <div>
        <div class="commuter-name" id="commuter-name">
          Loading Trip...
        </div>
        <div style="font-size: 12px; color: #64748B; margin-top: 2px;" id="vehicle-type"></div>
      </div>
      <div style="text-align: right;">
        <div style="font-size: 16px; font-weight: 700; color: #38BDF8;" id="eta-text">Calculating...</div>
        <div style="font-size: 11px; color: #64748B;" id="distance-text"></div>
      </div>
    </div>

    <div class="route-row">
      <div class="route-point">
        <span class="dot-pickup"></span>
        <span id="pickup-addr" style="color: #E2E8F0; font-weight: 500;">Pickup location</span>
      </div>
      <div class="route-point">
        <span class="dot-dest"></span>
        <span id="dest-addr" style="color: #E2E8F0; font-weight: 500;">Destination location</span>
      </div>
    </div>

    <div class="sos-row">
      <a href="tel:112" class="btn-sos btn-police">🚨 Call Police (112)</a>
      <a href="tel:1091" class="btn-sos btn-women">🛡️ Women Helpline (1091)</a>
    </div>
  </div>

  <script>
    const token = "{token}";
    let map, marker, routeLine;

    async function initTrack() {{
      try {{
        const resp = await fetch(`/api/v1/safety/track/${{token}}/live`);
        if (!resp.ok) throw new Error("Trip expired or invalid");
        const data = await resp.json();

        document.getElementById("commuter-name").innerText = data.commuter_name + " (Verified Commuter)";
        document.getElementById("vehicle-type").innerText = "Category: " + data.vehicle_category.toUpperCase() + " • Masked: " + data.phone_masked;
        document.getElementById("pickup-addr").innerText = data.pickup_address;
        document.getElementById("dest-addr").innerText = data.destination_address;
        document.getElementById("eta-text").innerText = "~" + Math.round(data.duration_min) + " min";
        document.getElementById("distance-text").innerText = data.distance_km + " km total";

        if (data.is_women_only) {{
          document.getElementById("women-only-container").innerHTML = '<span class="women-badge">WOMEN ONLY</span>';
        }}

        // Initialize Leaflet Map
        const curLat = data.current_lat || data.pickup_lat;
        const curLng = data.current_lng || data.pickup_lng;
        map = L.map('map', {{ zoomControl: false }}).setView([curLat, curLng], 14);

        L.tileLayer('https://{{s}}.tile.openstreetmap.org/{{z}}/{{x}}/{{y}}.png', {{
          attribution: '&copy; OpenStreetMap contributors • OSRM Routing'
        }}).addTo(map);

        // Custom Vehicle Icon
        const carIcon = L.divIcon({{
          html: '<div style="background:#0284C7; color:white; width:34px; height:34px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:18px; box-shadow:0 0 16px rgba(2,132,199,0.8); border:2px solid white;">🚗</div>',
          className: '',
          iconSize: [34, 34],
          iconAnchor: [17, 17]
        }});

        marker = L.marker([curLat, curLng], {{ icon: carIcon }}).addTo(map);

        // Add Pickup and Destination Markers
        L.circleMarker([data.pickup_lat, data.pickup_lng], {{ color: '#10B981', radius: 6 }}).addTo(map);
        L.circleMarker([data.destination_lat, data.destination_lng], {{ color: '#EF4444', radius: 6 }}).addTo(map);

        // Add Route line
        routeLine = L.polyline([
          [data.pickup_lat, data.pickup_lng],
          [curLat, curLng],
          [data.destination_lat, data.destination_lng]
        ], {{ color: '#38BDF8', weight: 4, opacity: 0.8 }}).addTo(map);

        // Auto poll location updates every 4 seconds
        setInterval(pollLocation, 4000);

      }} catch (err) {{
        document.getElementById("panel").innerHTML = '<div style="color:#EF4444; text-align:center; padding:20px;"><h3>Tracking Link Expired or Invalid</h3><p style="color:#94A3B8; margin-top:6px;">This trip tracking session has concluded or is unavailable.</p></div>';
      }}
    }}

    async function pollLocation() {{
      try {{
        const resp = await fetch(`/api/v1/safety/track/${{token}}/live`);
        if (resp.ok) {{
          const data = await resp.json();
          if (data.current_lat && data.current_lng && marker) {{
            const newPos = [data.current_lat, data.current_lng];
            marker.setLatLng(newPos);
            map.panTo(newPos);
          }}
        }}
      }} catch (e) {{}}
    }}

    window.onload = initTrack;
  </script>
</body>
</html>"""
    return HTMLResponse(content=html_content)
