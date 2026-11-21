"""Ola Mobility Provider Integration.

Complies strictly with API guidelines:
- Never scrapes Ola applications or uses reverse-engineered private endpoints.
- Uses official Ola API endpoints only if authorized credentials exist.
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


class OlaMobilityProvider(BaseMobilityProvider):
    provider_id = "ola"
    provider_name = "Ola"
    auth_mode = "api_key"

    def is_configured(self) -> bool:
        return bool(settings.OLA_API_KEY)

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
                    resp = await client.get(
                        "https://devapi.olacabs.com/v1/booking/create",
                        params={
                            "pickup_lat": pickup_lat,
                            "pickup_lng": pickup_lng,
                            "drop_lat": dropoff_lat,
                            "drop_lng": dropoff_lng,
                        },
                        headers={"X-APP-TOKEN": settings.OLA_API_KEY},
                    )
                    if resp.status_code == 200:
                        data = resp.json()
                        for ride in data.get("categories", []):
                            cat = "auto" if "auto" in ride.get("id", "").lower() else "bike" if "bike" in ride.get("id", "").lower() else "cab"
                            if vehicle_category and cat != vehicle_category:
                                continue
                            fare = float(ride.get("fare", 0))
                            quotes.append(
                                ProviderFareQuote(
                                    provider_id=self.provider_id,
                                    provider_name=self.provider_name,
                                    vehicle_category=cat,
                                    tier_name=ride.get("display_name", "Ola"),
                                    fare_min=round(fare * 0.95),
                                    fare_max=round(fare * 1.05),
                                    fare_display=f"₹{int(fare)}",
                                    currency="INR",
                                    eta_minutes=int(ride.get("eta", 4)),
                                    is_verified_quote=True,
                                    data_source="verified_partner_api",
                                    quote_timestamp=now,
                                    disclaimer="Verified live quote from official Ola Partner API.",
                                    deep_link_url=f"https://book.olacabs.com/?lat={pickup_lat}&lng={pickup_lng}&drop_lat={dropoff_lat}&drop_lng={dropoff_lng}",
                                )
                            )
                        if quotes:
                            return quotes
            except Exception as e:
                logger.warning("[OlaProvider] Official API call failed or timed out: %s. Using rate card fallback.", e)

        # 2. Honest Indicative Fallback (No live API credentials configured)
        deep_link = f"https://book.olacabs.com/?lat={pickup_lat}&lng={pickup_lng}&drop_lat={dropoff_lat}&drop_lng={dropoff_lng}"
        disclaimer = "Indicative estimate based on local city rate cards. Official Ola API partner credentials pending authorization."

        # Auto
        if not vehicle_category or vehicle_category == "auto":
            f_min, f_max = CityRateCardEngine.calculate_indicative_fare("auto", distance_km, duration_minutes, city)
            quotes.append(
                ProviderFareQuote(
                    provider_id=self.provider_id,
                    provider_name=self.provider_name,
                    vehicle_category="auto",
                    tier_name="Ola Auto",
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

        # Cab (Ola Mini)
        if not vehicle_category or vehicle_category == "cab":
            f_min, f_max = CityRateCardEngine.calculate_indicative_fare("cab_mini", distance_km, duration_minutes, city)
            quotes.append(
                ProviderFareQuote(
                    provider_id=self.provider_id,
                    provider_name=self.provider_name,
                    vehicle_category="cab",
                    tier_name="Ola Mini (Compact)",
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

            # Cab (Ola Prime Sedan)
            s_min, s_max = CityRateCardEngine.calculate_indicative_fare("cab_sedan", distance_km, duration_minutes, city)
            quotes.append(
                ProviderFareQuote(
                    provider_id=self.provider_id,
                    provider_name=self.provider_name,
                    vehicle_category="cab",
                    tier_name="Ola Prime Sedan",
                    fare_min=s_min,
                    fare_max=s_max,
                    fare_display=f"₹{int(s_min)} - ₹{int(s_max)}",
                    currency="INR",
                    eta_minutes=6,
                    is_verified_quote=False,
                    data_source="indicative_city_rate_card",
                    quote_timestamp=now,
                    disclaimer=disclaimer,
                    deep_link_url=deep_link,
                )
            )

        # Bike (Ola Bike)
        if not vehicle_category or vehicle_category == "bike":
            b_min, b_max = CityRateCardEngine.calculate_indicative_fare("bike", distance_km, duration_minutes, city)
            quotes.append(
                ProviderFareQuote(
                    provider_id=self.provider_id,
                    provider_name=self.provider_name,
                    vehicle_category="bike",
                    tier_name="Ola Bike Taxi",
                    fare_min=b_min,
                    fare_max=b_max,
                    fare_display=f"₹{int(b_min)} - ₹{int(b_max)}",
                    currency="INR",
                    eta_minutes=3,
                    is_verified_quote=False,
                    data_source="indicative_city_rate_card",
                    quote_timestamp=now,
                    disclaimer=disclaimer,
                    deep_link_url=deep_link,
                )
            )

        return quotes
