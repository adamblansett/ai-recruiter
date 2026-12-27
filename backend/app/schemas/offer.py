import uuid
from datetime import date, datetime
from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, EmailStr, Field


class OfferInput(BaseModel):
    job_id: Optional[uuid.UUID] = None
    company_name: str = Field(..., example="Stripe")
    role_title: str = Field(..., example="Staff Software Engineer")
    base_salary: float = Field(..., ge=0.0, description="Annual base compensation in USD")
    equity_value_annual: float = Field(default=0.0, ge=0.0, description="Expected annual equity (RSUs/options) vesting")
    bonus_target_annual: float = Field(default=0.0, ge=0.0, description="Annual performance bonus target")
    sign_on_bonus: float = Field(default=0.0, ge=0.0, description="One-time sign-on cash bonus")
    vesting_years: int = Field(default=4, ge=1, le=10)
    benefits_notes: Optional[str] = None


class CounterOfferTargets(BaseModel):
    target_base_salary: float
    target_equity_annual: float
    target_sign_on_bonus: float
    target_first_year_tc: float


class OfferEvaluationResult(BaseModel):
    company_name: str
    role_title: str
    first_year_tc: float
    recurring_annual_tc: float
    baseline_diff_base: float
    market_percentile: str
    recommendation: str  # 'ACCEPT', 'NEGOTIATE', 'DECLINE'
    verdict_summary: str
    leverage_points: List[str]
    counter_targets: CounterOfferTargets
    counter_offer_email_script: str
    talking_points_phone: List[str]


class OfferCompensationPayload(BaseModel):
    base_salary: float = Field(..., ge=0.0)
    equity_value_annual: float = Field(default=0.0, ge=0.0)
    bonus_target_annual: float = Field(default=0.0, ge=0.0)
    sign_on_bonus: float = Field(default=0.0, ge=0.0)
    currency: str = Field(default="USD", min_length=3, max_length=3)


class OfferAcceptedCandidatePayload(BaseModel):
    recruiter_candidate_id: str = Field(..., min_length=1, max_length=100)
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    phone: Optional[str] = Field(default=None, max_length=50)
    job_title: str = Field(..., min_length=1, max_length=150)
    department: str = Field(..., min_length=1, max_length=100)
    hire_date: date
    employment_type: Literal["FULL_TIME", "PART_TIME", "CONTRACTOR", "INTERN"] = "FULL_TIME"
    manager_email: Optional[EmailStr] = None
    offer_signed_doc_url: Optional[str] = Field(default=None, max_length=500)
    custom_fields: Dict[str, Any] = Field(default_factory=dict)


class OfferAcceptedWebhookPayload(BaseModel):
    schema_version: Literal["1.0"] = "1.0"
    event_id: str = Field(..., min_length=1, max_length=100)
    offer_id: str = Field(..., min_length=1, max_length=100)
    delivery_id: str = Field(..., min_length=1, max_length=100)
    event_type: Literal["candidate.offer_accepted"] = "candidate.offer_accepted"
    timestamp: datetime
    organization_id: uuid.UUID
    candidate: OfferAcceptedCandidatePayload
    compensation: Optional[OfferCompensationPayload] = None


class OfferAcceptRequest(BaseModel):
    offer_id: Optional[str] = Field(default=None, max_length=100)
    event_id: Optional[str] = Field(default=None, max_length=100)
    delivery_id: Optional[str] = Field(default=None, max_length=100)
    organization_id: Optional[uuid.UUID] = None
    candidate: OfferAcceptedCandidatePayload
    compensation: Optional[OfferCompensationPayload] = None
    dry_run: bool = Field(
        default=False,
        description="When true, builds and signs the canonical webhook envelope without dispatching over HTTP.",
    )


class OfferAcceptDispatchResponse(BaseModel):
    offer_id: str
    event_id: str
    delivery_id: str
    dispatched: bool
    status_code: Optional[int] = None
    signature_header: str
    timestamp_header: str
    payload: OfferAcceptedWebhookPayload
    hr_response: Optional[Dict[str, Any]] = None
