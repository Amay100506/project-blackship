"""Rapido Mobility Provider Integration.

Complies strictly with API guidelines:
- Never scrapes Rapido applications or uses reverse-engineered private endpoints.
- Uses official Rapido API endpoints only if authorized credentials exist.
- Otherwise returns honest indicative rate-card estimates clearly labeled.
"""

from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import List, Optional

import httpx

from app.core.config import settings
from app.core.providers.base import BaseMobilityProvider
from app.core.providers.rate_card import CityRateCardEngine
from app.schemas.schemas import ProviderFareQuote

logger = logging.getLogger(__name__)


class RapidoMobilityProvider(BaseMobilityProvider):
    provider_id = "rapido"
    provider_name = "Rapido"
    auth_mode = "api_key"

    def is_configured(self) -> bool:
        return bool(settings.RAPIDO_API_KEY)

    async def get_quotes(
        self,
        pickup_lat: float,
        pickup_lng: float,
        dropoff_lat: float,
        dropoff_lng: float,
        distance_km: float,
        duration_minutes: int,
        city: str,
        vehicle_category: Optional[str] = None,
    ) -> List[ProviderFareQuote]:
        quotes: List[ProviderFareQuote] = []
        now = datetime.now(timezone.utc)

        # 1. Attempt official partner API call if authorized
        if self.is_configured():
            try:
                async with httpx.AsyncClient(timeout=3.0) as client:
                    resp = await client.post(
                        "https://partner.rapido.bike/v1/fare-estimate",
                        json={
                            "pickup": {"lat": pickup_lat, "lng": pickup_lng},
                            "drop": {"lat": dropoff_lat, "lng": dropoff_lng},
                        },
                        headers={"Authorization": f"Bearer {settings.RAPIDO_API_KEY}"},
                    )
                    if resp.status_code == 200:
                        data = resp.json()
                        for ride in data.get("services", []):
                            cat = "bike" if "bike" in ride.get("service_type", "").lower() else "auto" if "auto" in ride.get("service_type", "").lower() else "cab"
                            if vehicle_category and cat != vehicle_category:
                                continue
                            f_min = float(ride.get("min_fare", 0))
                            f_max = float(ride.get("max_fare", f_min))
                            quotes.append(
                                ProviderFareQuote(
                                    provider_id=self.provider_id,
                                    provider_name=self.provider_name,
                                    vehicle_category=cat,
                                    tier_name=ride.get("display_name", "Rapido"),
                                    fare_min=f_min,
                                    fare_max=f_max,
                                    fare_display=f"₹{int(f_min)} - ₹{int(f_max)}" if f_min != f_max else f"₹{int(f_min)}",
                                    currency="INR",
                                    eta_minutes=int(ride.get("eta_minutes", 2)),
                                    is_verified_quote=True,
                                    data_source="verified_partner_api",
                                    quote_timestamp=now,
                                    disclaimer="Verified live quote from official Rapido Partner API.",
                                    deep_link_url=f"https://rapido.bike/ride?pickup_lat={pickup_lat}&pickup_lng={pickup_lng}&drop_lat={dropoff_lat}&drop_lng={dropoff_lng}",
                                )
                            )
                        if quotes:
                            return quotes
            except Exception as e:
                logger.warning("[RapidoProvider] Official API call failed or timed out: %s. Using rate card fallback.", e)

        # 2. Honest Indicative Fallback (No live API credentials configured)
        deep_link = f"https://rapido.bike/ride?pickup_lat={pickup_lat}&pickup_lng={pickup_lng}&drop_lat={dropoff_lat}&drop_lng={dropoff_lng}"
        disclaimer = "Indicative estimate based on local city rate cards. Official Rapido API partner credentials pending authorization."

        # Bike (Rapido Bike Taxi - primary specialty)
        if not vehicle_category or vehicle_category == "bike":
            b_min, b_max = CityRateCardEngine.calculate_indicative_fare("bike", distance_km, duration_minutes, city)
            # Rapido bike is typically 5-10% below solo cab/auto
            quotes.append(
                ProviderFareQuote(
                    provider_id=self.provider_id,
                    provider_name=self.provider_name,
                    vehicle_category="bike",
                    tier_name="Rapido Bike Taxi",
                    fare_min=round(b_min * 0.95),
                    fare_max=round(b_max * 0.95),
                    fare_display=f"₹{int(round(b_min * 0.95))} - ₹{int(round(b_max * 0.95))}",
                    currency="INR",
                    eta_minutes=2,
                    is_verified_quote=False,
                    data_source="indicative_city_rate_card",
                    quote_timestamp=now,
                    disclaimer=disclaimer,
                    deep_link_url=deep_link,
                )
            )

        # Auto (Rapido Auto)
        if not vehicle_category or vehicle_category == "auto":
            f_min, f_max = CityRateCardEngine.calculate_indicative_fare("auto", distance_km, duration_minutes, city)
            quotes.append(
                ProviderFareQuote(
                    provider_id=self.provider_id,
                    provider_name=self.provider_name,
                    vehicle_category="auto",
                    tier_name="Rapido Auto",
                    fare_min=f_min,
                    fare_max=f_max,
                    fare_display=f"₹{int(f_min)} - ₹{int(f_max)}",
                    currency="INR",
                    eta_minutes=3,
                    is_verified_quote=False,
                    data_source="indicative_city_rate_card",
                    quote_timestamp=now,
                    disclaimer=disclaimer,
                    deep_link_url=deep_link,
                )
            )

        # Cab (Rapido Cabs)
        if not vehicle_category or vehicle_category == "cab":
            f_min, f_max = CityRateCardEngine.calculate_indicative_fare("cab_mini", distance_km, duration_minutes, city)
            quotes.append(
                ProviderFareQuote(
                    provider_id=self.provider_id,
                    provider_name=self.provider_name,
                    vehicle_category="cab",
                    tier_name="Rapido Cab (Compact)",
                    fare_min=f_min,
                    fare_max=f_max,
                    fare_display=f"₹{int(f_min)} - ₹{int(f_max)}",
                    currency="INR",
                    eta_minutes=4,
                    is_verified_quote=False,
                    data_source="indicative_city_rate_card",
                    quote_timestamp=now,
                    disclaimer=disclaimer,
                    deep_link_url=deep_link,
                )
            )

        return quotes
