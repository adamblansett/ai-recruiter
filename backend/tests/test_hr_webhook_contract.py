import hashlib
import hmac
import json
import re
import time
import uuid
from datetime import date, datetime
from pathlib import Path
from typing import Any, Dict

import pytest
from fastapi import FastAPI, Header, HTTPException, Request
from httpx import ASGITransport, AsyncClient

from app.schemas.offer import (
    OfferAcceptedCandidatePayload,
    OfferAcceptedWebhookPayload,
    OfferAcceptRequest,
    OfferCompensationPayload,
)
from app.services.hr_webhook_service import CONTRACT_VERSION, HRWebhookService

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
CONTRACT_PATH = REPO_ROOT / "contracts" / "offer_accepted.v1.json"
SIBLING_HR_CONTRACT_PATH = (
    REPO_ROOT.parent / "ai-hr-platform" / "contracts" / "offer_accepted.v1.json"
)

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def validate_against_contract_schema(
    instance: Any, schema: Dict[str, Any], path: str = "$"
) -> None:
    """Zero-dependency validator for contracts/offer_accepted.v1.json subset of JSON Schema Draft 2020-12."""
    expected_type = schema.get("type")
    if expected_type is not None:
        allowed_types = expected_type if isinstance(expected_type, list) else [expected_type]
        type_matches = False
        for t in allowed_types:
            if t == "null" and instance is None:
                type_matches = True
            elif t == "object" and isinstance(instance, dict):
                type_matches = True
            elif t == "string" and isinstance(instance, str):
                type_matches = True
            elif (
                t == "number"
                and isinstance(instance, (int, float))
                and not isinstance(instance, bool)
            ):
                type_matches = True
            elif t == "integer" and isinstance(instance, int) and not isinstance(instance, bool):
                type_matches = True
            elif t == "boolean" and isinstance(instance, bool):
                type_matches = True
            elif t == "array" and isinstance(instance, list):
                type_matches = True
        assert type_matches, f"{path}: expected type {allowed_types}, got {type(instance).__name__}"

    if instance is None:
        return

    if "const" in schema:
        assert instance == schema["const"], (
            f"{path}: expected const {schema['const']!r}, got {instance!r}"
        )

    if "enum" in schema:
        assert instance in schema["enum"], f"{path}: {instance!r} not in enum {schema['enum']!r}"

    if isinstance(instance, str):
        if "minLength" in schema:
            assert len(instance) >= schema["minLength"], f"{path}: length < {schema['minLength']}"
        if "maxLength" in schema:
            assert len(instance) <= schema["maxLength"], f"{path}: length > {schema['maxLength']}"
        fmt = schema.get("format")
        if fmt == "uuid":
            uuid.UUID(instance)
        elif fmt == "email":
            assert EMAIL_RE.match(instance), f"{path}: invalid email {instance!r}"
        elif fmt == "date":
            date.fromisoformat(instance)
        elif fmt == "date-time":
            datetime.fromisoformat(instance.replace("Z", "+00:00"))

    if isinstance(instance, (int, float)) and not isinstance(instance, bool):
        if "minimum" in schema:
            assert instance >= schema["minimum"], (
                f"{path}: {instance} < minimum {schema['minimum']}"
            )

    if isinstance(instance, dict):
        for req_key in schema.get("required", []):
            assert req_key in instance, f"{path}: missing required key {req_key!r}"
        props = schema.get("properties", {})
        if schema.get("additionalProperties") is False:
            extra = set(instance.keys()) - set(props.keys())
            assert not extra, f"{path}: unexpected additional properties {sorted(extra)}"
        for key, val in instance.items():
            if key in props:
                validate_against_contract_schema(val, props[key], f"{path}.{key}")


def _sample_offer_request(**overrides: Any) -> OfferAcceptRequest:
    base: Dict[str, Any] = {
        "offer_id": "off_recruiter_contract_001",
        "event_id": "evt_recruiter_contract_001",
        "delivery_id": "dlv_recruiter_contract_001",
        "organization_id": uuid.UUID("11111111-1111-1111-1111-111111111111"),
        "candidate": OfferAcceptedCandidatePayload(
            recruiter_candidate_id="cand_recruiter_42",
            first_name="Elena",
            last_name="Rostova",
            email="elena.rostova@example.com",
            phone="+1-555-019-4410",
            job_title="Staff Distributed Systems Engineer",
            department="Engineering",
            hire_date=date(2027, 1, 15),
            employment_type="FULL_TIME",
            manager_email="manager.sarah@example.com",
            offer_signed_doc_url="https://storage.internal/recruiter/offers/off_001_signed.pdf",
            custom_fields={"source": "ai-recruiter", "work_mode": "remote"},
        ),
        "compensation": OfferCompensationPayload(
            base_salary=215000.0,
            equity_value_annual=60000.0,
            bonus_target_annual=25000.0,
            sign_on_bonus=20000.0,
            currency="USD",
        ),
    }
    base.update(overrides)
    return OfferAcceptRequest(**base)


def test_contract_schema_fixture_is_valid_and_parses_into_sender_schema():
    assert CONTRACT_PATH.exists(), f"Missing contract fixture: {CONTRACT_PATH}"
    contract = json.loads(CONTRACT_PATH.read_text(encoding="utf-8"))

    assert contract["title"] == "OfferAcceptedWebhookV1"
    assert contract["properties"]["schema_version"]["const"] == CONTRACT_VERSION
    assert contract["x-webhook-protocol"]["signature_algorithm"] == "HMAC-SHA256"
    assert contract["x-webhook-protocol"]["replay_window_seconds"] == 300

    example = contract["examples"][0]
    validate_against_contract_schema(example, contract)

    # Also verify optional jsonschema package if available
    try:
        import jsonschema  # type: ignore[import-untyped]

        jsonschema.validate(instance=example, schema=contract)
    except ImportError:
        pass

    parsed = OfferAcceptedWebhookPayload.model_validate(example)
    assert parsed.event_type == "candidate.offer_accepted"
    assert parsed.offer_id == example["offer_id"]
    assert parsed.delivery_id == example["delivery_id"]


def test_generated_payload_conforms_to_contract_and_timestamp_bound_hmac():
    contract = json.loads(CONTRACT_PATH.read_text(encoding="utf-8"))
    req = _sample_offer_request()
    payload = HRWebhookService.build_offer_accepted_payload(req)

    serialized_dict = payload.model_dump(mode="json")
    validate_against_contract_schema(serialized_dict, contract)

    secret = "shared-contract-test-hmac-secret-32chars"
    ts = int(time.time())
    raw_body, headers = HRWebhookService.build_signed_request(payload, secret=secret, timestamp=ts)

    assert headers["Content-Type"] == "application/json"
    assert headers["X-Recruiter-Timestamp"] == str(ts)
    assert headers["X-Recruiter-Delivery-Id"] == payload.delivery_id
    assert headers["X-Contract-Version"] == CONTRACT_VERSION
    assert headers["X-Recruiter-Signature"].startswith("sha256=")

    expected_digest = hmac.new(
        secret.encode("utf-8"),
        f"{ts}.".encode("utf-8") + raw_body,
        hashlib.sha256,
    ).hexdigest()
    assert headers["X-Recruiter-Signature"] == f"sha256={expected_digest}"

    # Mutating either body or timestamp must break the HMAC signature
    tampered_sig = HRWebhookService.compute_hmac_signature(raw_body + b" ", secret, str(ts))
    assert tampered_sig != headers["X-Recruiter-Signature"]
    shifted_ts_sig = HRWebhookService.compute_hmac_signature(raw_body, secret, str(ts + 1))
    assert shifted_ts_sig != headers["X-Recruiter-Signature"]


@pytest.mark.asyncio
async def test_accept_offer_api_dry_run_produces_valid_signed_contract(client):
    contract = json.loads(CONTRACT_PATH.read_text(encoding="utf-8"))
    response = await client.post(
        "/api/v1/offers/accept",
        json={
            "offer_id": "off_api_dryrun_001",
            "delivery_id": "dlv_api_dryrun_001",
            "organization_id": "11111111-1111-1111-1111-111111111111",
            "dry_run": True,
            "candidate": {
                "recruiter_candidate_id": "cand_api_001",
                "first_name": "Marcus",
                "last_name": "Vance",
                "email": "marcus.vance@example.com",
                "job_title": "Principal AI Systems Architect",
                "department": "Engineering",
                "hire_date": "2027-02-01",
                "employment_type": "FULL_TIME",
            },
            "compensation": {
                "base_salary": 240000.0,
                "equity_value_annual": 75000.0,
                "bonus_target_annual": 30000.0,
                "sign_on_bonus": 25000.0,
                "currency": "USD",
            },
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert body["dispatched"] is False
    assert body["offer_id"] == "off_api_dryrun_001"
    assert body["delivery_id"] == "dlv_api_dryrun_001"
    assert body["signature_header"].startswith("sha256=")
    assert body["timestamp_header"].isdigit()
    validate_against_contract_schema(body["payload"], contract)


@pytest.mark.asyncio
async def test_dispatch_offer_accepted_against_hmac_verifying_receiver():
    shared_secret = "combined-demo-shared-hmac-secret-key"
    seen_offers: Dict[str, str] = {}

    receiver_app = FastAPI()

    @receiver_app.post("/api/v1/webhooks/recruiter/offer-accepted")
    async def mock_hr_receiver(
        request: Request,
        x_recruiter_signature: str | None = Header(None, alias="X-Recruiter-Signature"),
        x_recruiter_timestamp: str | None = Header(None, alias="X-Recruiter-Timestamp"),
        x_recruiter_delivery_id: str | None = Header(None, alias="X-Recruiter-Delivery-Id"),
    ):
        if not x_recruiter_timestamp or abs(int(time.time()) - int(x_recruiter_timestamp)) > 300:
            raise HTTPException(status_code=401, detail="Stale or missing timestamp")
        raw = await request.body()
        expected = HRWebhookService.compute_hmac_signature(
            raw, shared_secret, x_recruiter_timestamp
        )
        if not x_recruiter_signature or not hmac.compare_digest(expected, x_recruiter_signature):
            raise HTTPException(status_code=401, detail="Invalid signature")

        data = json.loads(raw.decode("utf-8"))
        offer_id = data["offer_id"]
        if offer_id in seen_offers:
            return {
                "success": True,
                "duplicate": True,
                "employee_id": seen_offers[offer_id],
                "onboarding_tasks_created": 0,
                "delivery_id": x_recruiter_delivery_id,
            }
        emp_id = str(uuid.uuid4())
        seen_offers[offer_id] = emp_id
        return {
            "success": True,
            "duplicate": False,
            "employee_id": emp_id,
            "onboarding_tasks_created": 4,
            "delivery_id": x_recruiter_delivery_id,
        }

    req = _sample_offer_request()
    async with AsyncClient(
        transport=ASGITransport(app=receiver_app),
        base_url="http://hr-backend",
    ) as receiver_client:
        first = await HRWebhookService.dispatch_offer_accepted(
            req,
            webhook_url="/api/v1/webhooks/recruiter/offer-accepted",
            secret=shared_secret,
            http_client=receiver_client,
        )
        assert first.dispatched is True
        assert first.status_code == 200
        assert first.hr_response["duplicate"] is False
        assert first.hr_response["onboarding_tasks_created"] == 4

        # Duplicate delivery with same offer_id is idempotent
        second = await HRWebhookService.dispatch_offer_accepted(
            req,
            webhook_url="/api/v1/webhooks/recruiter/offer-accepted",
            secret=shared_secret,
            http_client=receiver_client,
        )
        assert second.dispatched is True
        assert second.status_code == 200
        assert second.hr_response["duplicate"] is True
        assert second.hr_response["employee_id"] == first.hr_response["employee_id"]

        # Wrong secret is rejected with HTTP 401
        bad_secret = await HRWebhookService.dispatch_offer_accepted(
            req,
            webhook_url="/api/v1/webhooks/recruiter/offer-accepted",
            secret="wrong-secret",
            http_client=receiver_client,
        )
        assert bad_secret.dispatched is False
        assert bad_secret.status_code == 401

        # Stale timestamp outside replay window is rejected with HTTP 401
        stale = await HRWebhookService.dispatch_offer_accepted(
            req,
            webhook_url="/api/v1/webhooks/recruiter/offer-accepted",
            secret=shared_secret,
            timestamp=int(time.time()) - 3600,
            http_client=receiver_client,
        )
        assert stale.dispatched is False
        assert stale.status_code == 401


def test_cross_repo_contract_fixture_parity_when_sibling_present():
    if not SIBLING_HR_CONTRACT_PATH.exists():
        pytest.skip("Sibling ai-hr-platform checkout not present in standalone CI")
    assert CONTRACT_PATH.read_text(encoding="utf-8") == SIBLING_HR_CONTRACT_PATH.read_text(
        encoding="utf-8"
    ), "contracts/offer_accepted.v1.json drifted between ai-recruiter and ai-hr-platform"
