from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.offer import (
    OfferAcceptDispatchResponse,
    OfferAcceptRequest,
    OfferEvaluationResult,
    OfferInput,
)
from app.services.hr_webhook_service import hr_webhook_service
from app.services.offer_service import OfferService

router = APIRouter(prefix="/offers", tags=["Salary Negotiation & Offers"])


@router.post(
    "/evaluate",
    response_model=OfferEvaluationResult,
    summary="Evaluate Compensation Offer & Generate Negotiation Counter-Script",
)
async def evaluate_job_offer(
    offer: OfferInput,
    db: AsyncSession = Depends(get_db),
):
    """
    Evaluates an employment offer against market benchmarks (Staff/Senior US Remote)
    and candidate minimum baseline ($185k+), generating customized negotiation scripts.
    """
    try:
        return await OfferService.evaluate_offer(db, offer)
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))


@router.post(
    "/accept",
    response_model=OfferAcceptDispatchResponse,
    summary="Accept Offer & Dispatch HMAC-Signed Onboarding Webhook to ai-hr-platform",
)
async def accept_job_offer(request: OfferAcceptRequest):
    """
    Builds a canonical `offer_accepted.v1` contract payload, signs it with HMAC-SHA256
    and a replay-protected timestamp, and dispatches it to ai-hr-platform.
    """
    try:
        return await hr_webhook_service.dispatch_offer_accepted(request)
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Failed to dispatch offer acceptance webhook: {exc}")

