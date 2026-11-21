"""Uber Mobility Provider Integration.

Complies strictly with API guidelines:
- Never scrapes Uber applications or uses reverse-engineered private endpoints.
- Uses official Uber API endpoints only if authorized credentials exist.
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


class UberMobilityProvider(BaseMobilityProvider):
    provider_id = "uber"
    provider_name = "Uber"
    auth_mode = "server_token"

    def is_configured(self) -> bool:
        return bool(settings.UBER_SERVER_TOKEN or settings.UBER_CLIENT_ID)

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
                        "https://api.uber.com/v1.2/estimates/price",
                        params={
                            "start_latitude": pickup_lat,
                            "start_longitude": pickup_lng,
                            "end_latitude": dropoff_lat,
                            "end_longitude": dropoff_lng,
                        },
                        headers={"Authorization": f"Token {settings.UBER_SERVER_TOKEN}"},
                    )
                    if resp.status_code == 200:
                        data = resp.json()
                        for p in data.get("prices", []):
                            cat = "bike" if "moto" in p.get("display_name", "").lower() else "auto" if "auto" in p.get("display_name", "").lower() else "cab"
                            if vehicle_category and cat != vehicle_category:
                                continue
                            quotes.append(
                                ProviderFareQuote(
                                    provider_id=self.provider_id,
                                    provider_name=self.provider_name,
                                    vehicle_category=cat,
                                    tier_name=p.get("display_name", "Uber"),
                                    fare_min=float(p.get("low_estimate", 0)),
                                    fare_max=float(p.get("high_estimate", 0)),
                                    fare_display=f"₹{p.get('estimate', '')}",
                                    currency="INR",
                                    eta_minutes=max(2, int(p.get("duration", 0) / 60)),
                                    is_verified_quote=True,
                                    data_source="verified_partner_api",
                                    quote_timestamp=now,
                                    disclaimer="Verified live quote from official Uber Partner API.",
                                    deep_link_url=f"https://m.uber.com/ul/?action=setPickup&pickup[latitude]={pickup_lat}&pickup[longitude]={pickup_lng}&dropoff[latitude]={dropoff_lat}&dropoff[longitude]={dropoff_lng}",
                                )
                            )
                        if quotes:
                            return quotes
            except Exception as e:
                logger.warning("[UberProvider] Official API call failed or timed out: %s. Using rate card fallback.", e)

        # 2. Honest Indicative Fallback (No live API credentials configured)
        deep_link = f"https://m.uber.com/ul/?action=setPickup&pickup[latitude]={pickup_lat}&pickup[longitude]={pickup_lng}&dropoff[latitude]={dropoff_lat}&dropoff[longitude]={dropoff_lng}"
        disclaimer = "Indicative estimate based on local city rate cards. Official Uber API partner credentials pending authorization."

        # Auto
        if not vehicle_category or vehicle_category == "auto":
            f_min, f_max = CityRateCardEngine.calculate_indicative_fare("auto", distance_km, duration_minutes, city)
            quotes.append(
                ProviderFareQuote(
                    provider_id=self.provider_id,
                    provider_name=self.provider_name,
                    vehicle_category="auto",
                    tier_name="Uber Auto",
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

        # Cab (Uber Go)
        if not vehicle_category or vehicle_category == "cab":
            f_min, f_max = CityRateCardEngine.calculate_indicative_fare("cab_mini", distance_km, duration_minutes, city)
            quotes.append(
                ProviderFareQuote(
                    provider_id=self.provider_id,
                    provider_name=self.provider_name,
                    vehicle_category="cab",
                    tier_name="Uber Go (Hatchback)",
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

            # Cab (Uber Premier)
            s_min, s_max = CityRateCardEngine.calculate_indicative_fare("cab_sedan", distance_km, duration_minutes, city)
            quotes.append(
                ProviderFareQuote(
                    provider_id=self.provider_id,
                    provider_name=self.provider_name,
                    vehicle_category="cab",
                    tier_name="Uber Premier (Sedan)",
                    fare_min=s_min,
                    fare_max=s_max,
                    fare_display=f"₹{int(s_min)} - ₹{int(s_max)}",
                    currency="INR",
                    eta_minutes=5,
                    is_verified_quote=False,
                    data_source="indicative_city_rate_card",
                    quote_timestamp=now,
                    disclaimer=disclaimer,
                    deep_link_url=deep_link,
                )
            )

        # Bike (Uber Moto)
        if not vehicle_category or vehicle_category == "bike":
            b_min, b_max = CityRateCardEngine.calculate_indicative_fare("bike", distance_km, duration_minutes, city)
            quotes.append(
                ProviderFareQuote(
                    provider_id=self.provider_id,
                    provider_name=self.provider_name,
                    vehicle_category="bike",
                    tier_name="Uber Moto (Bike)",
                    fare_min=b_min,
                    fare_max=b_max,
                    fare_display=f"₹{int(b_min)} - ₹{int(b_max)}",
                    currency="INR",
                    eta_minutes=2,
                    is_verified_quote=False,
                    data_source="indicative_city_rate_card",
                    quote_timestamp=now,
                    disclaimer=disclaimer,
                    deep_link_url=deep_link,
                )
            )

        return quotes
