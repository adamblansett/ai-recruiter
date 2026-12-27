import hashlib
import hmac
import json
import time
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, Literal, Optional, Tuple

import httpx

from app.config import settings
from app.schemas.offer import (
    OfferAcceptDispatchResponse,
    OfferAcceptedWebhookPayload,
    OfferAcceptRequest,
)

CONTRACT_VERSION: Literal["1.0"] = "1.0"
CANONICAL_EVENT_TYPE: Literal["candidate.offer_accepted"] = "candidate.offer_accepted"


class HRWebhookService:
    """Builds, signs (HMAC-SHA256 + timestamp), and dispatches offer-accepted webhooks to ai-hr-platform."""

    @staticmethod
    def build_offer_accepted_payload(
        req: OfferAcceptRequest,
        *,
        timestamp: Optional[datetime] = None,
    ) -> OfferAcceptedWebhookPayload:
        org_id = req.organization_id or uuid.UUID(settings.HR_PLATFORM_DEFAULT_ORG_ID)
        event_ts = timestamp or datetime.now(timezone.utc)
        offer_id = req.offer_id or f"off_{uuid.uuid4().hex[:12]}"
        event_id = req.event_id or f"evt_{uuid.uuid4().hex[:12]}"
        delivery_id = req.delivery_id or f"dlv_{uuid.uuid4().hex[:12]}"

        return OfferAcceptedWebhookPayload(
            schema_version=CONTRACT_VERSION,
            event_id=event_id,
            offer_id=offer_id,
            delivery_id=delivery_id,
            event_type=CANONICAL_EVENT_TYPE,
            timestamp=event_ts,
            organization_id=org_id,
            candidate=req.candidate,
            compensation=req.compensation,
        )

    @staticmethod
    def serialize_payload(payload: OfferAcceptedWebhookPayload) -> bytes:
        """Serialize payload deterministically to compact UTF-8 JSON bytes."""
        data = payload.model_dump(mode="json")
        return json.dumps(data, separators=(",", ":"), sort_keys=True).encode("utf-8")

    @staticmethod
    def compute_hmac_signature(raw_body: bytes, secret: str, timestamp: str) -> str:
        """Compute canonical timestamp-bound HMAC-SHA256 header value: sha256=<hex_digest>."""
        signing_input = f"{timestamp}.".encode("utf-8") + raw_body
        digest = hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).hexdigest()
        return f"sha256={digest}"

    @classmethod
    def build_signed_request(
        cls,
        payload: OfferAcceptedWebhookPayload,
        *,
        secret: Optional[str] = None,
        timestamp: Optional[int] = None,
    ) -> Tuple[bytes, Dict[str, str]]:
        """Serialize a canonical payload and return (raw_body, signed_http_headers)."""
        raw_body = cls.serialize_payload(payload)
        shared_secret = secret if secret is not None else settings.HR_WEBHOOK_HMAC_SECRET
        ts_str = str(int(timestamp if timestamp is not None else time.time()))
        signature_header = cls.compute_hmac_signature(raw_body, shared_secret, ts_str)

        headers = {
            "Content-Type": "application/json",
            "X-Recruiter-Signature": signature_header,
            "X-Recruiter-Timestamp": ts_str,
            "X-Recruiter-Delivery-Id": payload.delivery_id,
            "X-Contract-Version": CONTRACT_VERSION,
            "User-Agent": "ai-recruiter-webhook-dispatch/1.0",
        }
        return raw_body, headers

    @classmethod
    async def dispatch_offer_accepted(
        cls,
        req: OfferAcceptRequest,
        *,
        webhook_url: Optional[str] = None,
        secret: Optional[str] = None,
        timestamp: Optional[int] = None,
        http_client: Optional[httpx.AsyncClient] = None,
    ) -> OfferAcceptDispatchResponse:
        """Build, HMAC-sign, and optionally POST the offer-accepted event to ai-hr-platform."""
        payload = cls.build_offer_accepted_payload(req)
        raw_body, headers = cls.build_signed_request(
            payload,
            secret=secret,
            timestamp=timestamp,
        )

        if req.dry_run:
            return OfferAcceptDispatchResponse(
                offer_id=payload.offer_id,
                event_id=payload.event_id,
                delivery_id=payload.delivery_id,
                dispatched=False,
                status_code=None,
                signature_header=headers["X-Recruiter-Signature"],
                timestamp_header=headers["X-Recruiter-Timestamp"],
                payload=payload,
                hr_response=None,
            )

        target_url = webhook_url or settings.HR_PLATFORM_WEBHOOK_URL
        if http_client is not None:
            response = await http_client.post(target_url, content=raw_body, headers=headers)
        else:
            async with httpx.AsyncClient(timeout=settings.HR_WEBHOOK_TIMEOUT_SECONDS) as client:
                response = await client.post(target_url, content=raw_body, headers=headers)

        hr_body: Optional[Dict[str, Any]]
        try:
            hr_body = response.json()
        except Exception:
            hr_body = {"raw_body": response.text}

        return OfferAcceptDispatchResponse(
            offer_id=payload.offer_id,
            event_id=payload.event_id,
            delivery_id=payload.delivery_id,
            dispatched=200 <= response.status_code < 300,
            status_code=response.status_code,
            signature_header=headers["X-Recruiter-Signature"],
            timestamp_header=headers["X-Recruiter-Timestamp"],
            payload=payload,
            hr_response=hr_body,
        )


hr_webhook_service = HRWebhookService()
