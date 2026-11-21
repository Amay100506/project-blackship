"""Smart Fare Intelligence Manager.

Orchestrates multi-provider quote queries, caching, rate limiting,
route distance calculations, and smart savings comparison.
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import logging
import time
from datetime import datetime, timezone
from typing import Dict, List, Optional, Tuple

from app.core.providers.base import BaseMobilityProvider
from app.core.providers.ola import OlaMobilityProvider
from app.core.providers.rapido import RapidoMobilityProvider
from app.core.providers.uber import UberMobilityProvider
from app.schemas.schemas import (
    FareIntelligenceRequest,
    FareIntelligenceResponse,
    MyWhiteShipSharedEstimate,
    ProviderFareQuote,
    ProviderStatusInfo,
)
from app.utils.geo import haversine

logger = logging.getLogger(__name__)


class FareIntelligenceManager:
    """Coordinates mobility providers, caching, and savings intelligence."""

    def __init__(self):
        self.providers: Dict[str, BaseMobilityProvider] = {
            "uber": UberMobilityProvider(),
            "ola": OlaMobilityProvider(),
            "rapido": RapidoMobilityProvider(),
        }
        # In-memory quote cache: cache_key -> (timestamp, FareIntelligenceResponse)
        self._cache: Dict[str, Tuple[float, FareIntelligenceResponse]] = {}
        self.cache_ttl_seconds: int = 120
        # In-memory rate limiter: client_id -> list of request timestamps
        self._rate_limits: Dict[str, List[float]] = {}
        self.rate_limit_per_minute: int = 40

    def check_rate_limit(self, client_id: str) -> bool:
        """Sliding-window rate limiter (e.g. 40 reqs/min per user/IP)."""
        now = time.time()
        window_start = now - 60.0
        timestamps = self._rate_limits.get(client_id, [])
        valid_timestamps = [t for t in timestamps if t > window_start]
        if len(valid_timestamps) >= self.rate_limit_per_minute:
            return False
        valid_timestamps.append(now)
        self._rate_limits[client_id] = valid_timestamps
        return True

    def _generate_cache_key(self, req: FareIntelligenceRequest) -> str:
        key_raw = f"{round(req.pickup_lat, 3)}:{round(req.pickup_lng, 3)}:{round(req.dropoff_lat, 3)}:{round(req.dropoff_lng, 3)}:{req.city}:{req.vehicle_category}"
        return hashlib.sha256(key_raw.encode("utf-8")).hexdigest()

    def get_provider_statuses(self) -> List[ProviderStatusInfo]:
        """Return live connection and integration status for all supported providers."""
        return [p.get_status() for p in self.providers.values()]

    async def get_fare_intelligence(
        self,
        req: FareIntelligenceRequest,
        client_id: str = "default_user",
        force_refresh: bool = False,
    ) -> FareIntelligenceResponse:
        """Retrieve aggregated quotes, provider statuses, and shared commute savings."""
        cache_key = self._generate_cache_key(req)

        # 1. Check cache
        if not force_refresh and cache_key in self._cache:
            timestamp, cached_resp = self._cache[cache_key]
            if time.time() - timestamp < self.cache_ttl_seconds:
                return cached_resp

        # 2. Route calculation
        direct_km = haversine(req.pickup_lat, req.pickup_lng, req.dropoff_lat, req.dropoff_lng)
        # Urban road routing factor (typically 1.25x - 1.30x direct line distance)
        road_distance_km = max(0.5, round(direct_km * 1.28, 1))
        # Intra-city estimated traffic speed: ~24 km/h (2.5 mins per km)
        duration_minutes = max(3, round(road_distance_km * 2.5))

        # 3. Query all providers concurrently with per-call timeout
        tasks = []
        for p in self.providers.values():
            task = asyncio.wait_for(
                p.get_quotes(
                    pickup_lat=req.pickup_lat,
                    pickup_lng=req.pickup_lng,
                    dropoff_lat=req.dropoff_lat,
                    dropoff_lng=req.dropoff_lng,
                    distance_km=road_distance_km,
                    duration_minutes=duration_minutes,
                    city=req.city or "pune",
                    vehicle_category=req.vehicle_category,
                ),
                timeout=3.5,
            )
            tasks.append(task)

        results = await asyncio.gather(*tasks, return_exceptions=True)

        all_quotes: List[ProviderFareQuote] = []
        for res in results:
            if isinstance(res, list):
                all_quotes.extend(res)
            elif isinstance(res, Exception):
                logger.warning("[FareIntelligenceManager] Provider query failed or timed out: %s", res)

        # 4. Smart Savings Calculator
        # Solo benchmark: average of cab/auto solo market prices for this distance
        solo_quotes = [q.fare_min for q in all_quotes if q.vehicle_category in ("cab", "auto")]
        solo_benchmark = round(sum(solo_quotes) / len(solo_quotes), 1) if solo_quotes else round(road_distance_km * 22.0 + 40.0, 1)

        # My White Ship Shared pooled fare (cost shared between 2 to 3 commuters)
        white_ship_shared_fare = round(solo_benchmark * 0.42, 1) # ~58% savings in pooled car/auto
        savings_inr = max(15.0, round(solo_benchmark - white_ship_shared_fare, 1))
        savings_pct = round((savings_inr / solo_benchmark) * 100.0, 1) if solo_benchmark > 0 else 58.0

        shared_estimate = MyWhiteShipSharedEstimate(
            shared_fare_per_person=white_ship_shared_fare,
            solo_market_benchmark=solo_benchmark,
            potential_savings_inr=savings_inr,
            potential_savings_pct=savings_pct,
            available_pool_seats=2,
        )

        response = FareIntelligenceResponse(
            route_distance_km=road_distance_km,
            route_duration_minutes=duration_minutes,
            pickup_address=req.pickup_address,
            dropoff_address=req.dropoff_address,
            city=req.city or "Pune",
            quotes=all_quotes,
            white_ship_shared=shared_estimate,
            provider_statuses=self.get_provider_statuses(),
            retrieval_timestamp=datetime.now(timezone.utc),
            legal_disclaimer=(
                "All provider fares displayed are either from verified partner APIs where authorized or indicative estimates "
                "computed using local transport authority rate cards. My White Ship does not scrape third-party applications. "
                "Final fares are determined by individual mobility operators at time of booking."
            ),
        )

        # Store in cache
        self._cache[cache_key] = (time.time(), response)
        return response


fare_intelligence_manager = FareIntelligenceManager()
