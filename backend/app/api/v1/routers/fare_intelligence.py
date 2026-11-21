"""API Router for Smart Fare Intelligence."""

from __future__ import annotations

from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from app.core.providers.manager import fare_intelligence_manager
from app.core.providers.rate_card import CITY_RATE_CARDS
from app.schemas.schemas import (
    FareIntelligenceRequest,
    FareIntelligenceResponse,
    ProviderStatusInfo,
)

router = APIRouter(prefix="/fare-intelligence", tags=["fare-intelligence"])


@router.post(
    "/quotes",
    response_model=FareIntelligenceResponse,
    summary="Get multi-provider mobility fare intelligence and shared commute savings",
)
async def get_fare_intelligence_quotes(
    payload: FareIntelligenceRequest,
    request: Request,
    force_refresh: bool = Query(False, description="Bypass cache and force fresh quote retrieval"),
):
    """Retrieve verified and indicative fare quotes across Uber, Ola, Rapido, and My White Ship.
    
    Adheres to strict compliance:
    - Never scrapes apps.
    - Verified partner API data where credentials exist.
    - Honest indicative estimates based on official city transport rate cards when APIs are pending.
    - Calculates potential savings when choosing My White Ship shared commutes.
    """
    client_ip = request.client.host if request.client else "default_client"

    # Enforce sliding-window rate limit
    if not fare_intelligence_manager.check_rate_limit(client_ip):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded. Please wait a moment before refreshing fare quotes.",
        )

    return await fare_intelligence_manager.get_fare_intelligence(
        req=payload,
        client_id=client_ip,
        force_refresh=force_refresh,
    )


@router.get(
    "/providers",
    response_model=List[ProviderStatusInfo],
    summary="List supported mobility providers and official integration statuses",
)
async def list_mobility_providers():
    """Returns integration and authorization status for Uber, Ola, and Rapido."""
    return fare_intelligence_manager.get_provider_statuses()


@router.get(
    "/rate-cards",
    summary="Retrieve official city rate cards used for indicative fare calculations",
)
async def get_city_rate_cards():
    """Transparent inspection of transport authority baseline rates used for fallback."""
    return {"status": "success", "rate_cards": CITY_RATE_CARDS}
