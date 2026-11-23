import os
import uuid
from types import SimpleNamespace
import pytest
from httpx import AsyncClient
from unittest.mock import AsyncMock, MagicMock, patch

from app.config import settings
from app.schemas.outreach import OutreachApprovalRequest, OutreachDraftUpdate
from app.services.application_autofill_service import (
    ApplicationAutofillService,
    AutofillSubmitRequest,
)
from app.services.calendar_service import CalendarConflictRequest, CalendarService
from app.services.negotiation_simulator_service import (
    NegotiationSimulatorService,
    StartNegotiationPayload,
    SubmitCounterPayload,
)
from app.services.outreach_service import OutreachService
from app.services.tailored_artifact_service import TailoredArtifactService
from app.services.vector_cache_service import VectorCacheService


def test_autofill_preview_sanitization_and_confirmation_gate():
    preview = ApplicationAutofillService.generate_preview(
        job_id="job-12345678",
        job_title="Staff Backend Engineer",
        company_name="Datadog",
        ats_platform="greenhouse",
    )
    assert preview.dry_run is True
    assert preview.safety_status == "READY_FOR_CONFIRMATION"
    assert len(preview.fields) >= 12
    assert any(f.field_id == "email" and f.value == "adamblansett@gmail.com" for f in preview.fields)

    # Unconfirmed payload must raise ValueError
    with pytest.raises(ValueError, match="confirmation"):
        ApplicationAutofillService.submit_application(
            preview,
            AutofillSubmitRequest(application_id=preview.application_id, confirmed=False),
        )

    # Confirmed payload must sanitize XSS overrides and return receipt
    req_ok = AutofillSubmitRequest(
        application_id=preview.application_id,
        confirmed=True,
        custom_field_overrides={
            "custom_interest": "<script>alert(1)</script>Excited about Datadog's distributed ingestion!"
        },
    )
    res = ApplicationAutofillService.submit_application(preview, req_ok)
    assert res.success is True
    assert res.status == "SUBMITTED"
    assert res.confirmation_receipt_id.startswith("REC-GREENHOUSE-")
    assert "<script>" not in req_ok.custom_field_overrides["custom_interest"]


@pytest.mark.asyncio
async def test_autofill_live_greenhouse_question_extraction_and_endpoints(client: AsyncClient):
    ats, slug, ext_id = ApplicationAutofillService.parse_ats_url(
        "https://boards.greenhouse.io/datadog/jobs/5912849"
    )
    assert (ats, slug, ext_id) == ("greenhouse", "datadog", "5912849")

    l_ats, l_slug, l_id = ApplicationAutofillService.parse_ats_url(
        "https://jobs.lever.co/figma/a1b2c3d4"
    )
    assert (l_ats, l_slug, l_id) == ("lever", "figma", "a1b2c3d4")

    mock_gh_resp = MagicMock(status_code=200)
    mock_gh_resp.json.return_value = {
        "questions": [
            {
                "label": "First Name",
                "required": True,
                "fields": [{"name": "first_name", "type": "input_text"}],
            },
            {
                "label": "Why are you interested in Datadog's ingestion platform?",
                "required": True,
                "fields": [{"name": "question_9001", "type": "textarea"}],
            },
        ]
    }
    mock_httpx = AsyncMock()
    mock_httpx.__aenter__ = AsyncMock(return_value=mock_httpx)
    mock_httpx.__aexit__ = AsyncMock(return_value=None)
    mock_httpx.get = AsyncMock(return_value=mock_gh_resp)

    with patch("app.services.application_autofill_service.httpx.AsyncClient", return_value=mock_httpx):
        # 1. Chrome extension bridge /autofill-by-url
        url_res = await client.post(
            "/api/v1/jobs/autofill-by-url",
            json={
                "url": "https://boards.greenhouse.io/datadog/jobs/5912849",
                "title": "Staff Backend Engineer",
                "company_name": "Datadog",
            },
        )
        assert url_res.status_code == 200
        url_data = url_res.json()
        assert url_data["ats_platform"] == "greenhouse"
        assert any(f["field_id"] == "question_9001" for f in url_data["fields"])

        # 2. Preview endpoint by job_id
        job_id = uuid.uuid4()
        prev_res = await client.post(f"/api/v1/jobs/{job_id}/autofill-preview")
        assert prev_res.status_code == 200
        app_id = prev_res.json()["application_id"]

        # 3. Unconfirmed submit -> HTTP 400
        bad_sub = await client.post(
            f"/api/v1/jobs/{job_id}/autofill-submit",
            json={"application_id": app_id, "confirmed": False},
        )
        assert bad_sub.status_code == 400

        # 4. Confirmed submit -> HTTP 200
        ok_sub = await client.post(
            f"/api/v1/jobs/{job_id}/autofill-submit",
            json={"application_id": app_id, "confirmed": True},
        )
        assert ok_sub.status_code == 200
        assert ok_sub.json()["status"] == "SUBMITTED"


@pytest.mark.asyncio
async def test_vector_cache_service_and_endpoint(client: AsyncClient):
    VectorCacheService._index.clear()
    VectorCacheService._is_initialized = False
    VectorCacheService.initialize()

    VectorCacheService.index_jobs(
        [
            {
                "id": "job-kafka-1",
                "company_name": "Datadog",
                "title": "Staff Backend Engineer - Kafka Ingestion",
                "raw_description": "Build 150k/sec distributed Apache Kafka streaming pipelines in Python and Go.",
                "location": "Remote",
                "min_salary": 215000,
                "pipeline_stage": "QUALIFIED",
                "source_adapter": "greenhouse",
            },
            {
                "id": "job-ui-2",
                "company_name": "Acme Design",
                "title": "Brand Illustrator",
                "raw_description": "Vector graphics and typography design in Figma.",
                "location": "Remote",
                "min_salary": 140000,
                "pipeline_stage": "DISCOVERED",
                "source_adapter": "lever",
            },
        ],
        persist=False,
    )

    search_res = VectorCacheService.search("Apache Kafka streaming Python", top_k=2, threshold=0.4)
    assert search_res["results_count"] >= 1
    assert search_res["latency_ms"] < 50.0
    assert search_res["results"][0]["doc_id"] != "job-ui-2"

    api_res = await client.post(
        "/api/v1/jobs/vector-search",
        json={"query": "Kafka streaming Python", "top_k": 3, "threshold": 0.4},
    )
    assert api_res.status_code == 200
    assert api_res.json()["results_count"] >= 1


@pytest.mark.asyncio
async def test_calendar_interval_overlap_and_live_freebusy():
    for conflicting_time in ("09:30 AM", "12:15 PM", "04:30 PM", "16:15"):
        res = CalendarService.resolve_conflicts(
            CalendarConflictRequest(
                proposed_date="2026-11-24",
                proposed_time=conflicting_time,
                duration_minutes=30,
                company_name="Stripe",
            )
        )
        assert res.has_conflict is True, f"Expected conflict at {conflicting_time}"
        assert "conflict" in res.conflict_reason.lower()

    res_clear = CalendarService.resolve_conflicts(
        CalendarConflictRequest(
            proposed_date="2026-11-24",
            proposed_time="02:00 PM",
            duration_minutes=30,
            company_name="Stripe",
        )
    )
    assert res_clear.has_conflict is False

    # Test live freeBusy response parser with mocked httpx
    mock_fb_resp = MagicMock(status_code=200)
    mock_fb_resp.json.return_value = {
        "calendars": {
            "primary": {
                "busy": [
                    {
                        "start": "2026-11-24T14:00:00Z",
                        "end": "2026-11-24T15:00:00Z",
                    }
                ]
            }
        }
    }
    mock_httpx = AsyncMock()
    mock_httpx.__aenter__ = AsyncMock(return_value=mock_httpx)
    mock_httpx.__aexit__ = AsyncMock(return_value=None)
    mock_httpx.post = AsyncMock(return_value=mock_fb_resp)

    with patch("app.services.calendar_service.httpx.AsyncClient", return_value=mock_httpx):
        live_blocks = await CalendarService.fetch_live_busy_blocks("ya29.real-token", "2026-11-24")
        assert len(live_blocks) == 1
        assert live_blocks[0]["start_minute"] == 14 * 60
        assert live_blocks[0]["end_minute"] == 15 * 60

        live_conflict = CalendarService.resolve_conflicts(res_clear_req := CalendarConflictRequest(
            proposed_date="2026-11-24",
            proposed_time="02:15 PM",
            duration_minutes=30,
            company_name="Anthropic",
        ), busy_blocks=live_blocks)
        assert live_conflict.has_conflict is True
        assert res_clear_req.company_name == "Anthropic"


def test_negotiation_personas_and_evaluation():
    for p_type, expected_substr in [
        ("big_tech", "Rachel Miller"),
        ("series_a", "Alex Chen"),
        ("collaborative_hr", "Marcus Vance"),
        ("custom", "VP Engineering Panel"),
    ]:
        scenario = NegotiationSimulatorService.start_negotiation(
            StartNegotiationPayload(
                job_id="job-1",
                company_name="Anthropic",
                role_title="Staff Systems Engineer",
                persona_type=p_type,
                custom_persona_name="VP Engineering Panel" if p_type == "custom" else None,
            )
        )
        assert expected_substr in scenario.recruiter_persona
        assert scenario.current_offer.first_year_tc == 255000

    eval_res = NegotiationSimulatorService.evaluate_counter(
        SubmitCounterPayload(
            session_id="neg-test",
            round_number=1,
            counter_text=(
                "Thank you so much for extending this offer; I am genuinely thrilled and excited about joining the "
                "infrastructure engineering team at Anthropic! Given my 10+ years of experience architecting distributed "
                "systems at massive production scale, designing high-throughput event pipelines, and driving immediate "
                "reliability improvements from day one, I am targeting $215,000 base salary alongside $60,000 annual "
                "equity and a $25,000 sign-on bonus. If we can align on that total package structure, I am ready "
                "to sign immediately."
            ),
        )
    )
    assert eval_res.overall_tactical_score >= 80
    assert eval_res.revised_offer.first_year_tc > 255000

    weak_res = NegotiationSimulatorService.evaluate_counter(
        SubmitCounterPayload(
            session_id="neg-test",
            round_number=1,
            counter_text="Sounds good, thanks for sharing the offer package today.",
        )
    )
    assert weak_res.overall_tactical_score < 80


@pytest.mark.asyncio
async def test_ats_host_slug_and_url_schema_guards(client: AsyncClient):
    assert ApplicationAutofillService.parse_ats_url("https://evilgreenhouse.io/acme/jobs/123")[0] == "generic"
    assert ApplicationAutofillService.parse_ats_url("https://greenhouse.io.evil.com/acme/jobs/123")[0] == "generic"
    assert ApplicationAutofillService.parse_ats_url("https://boards.greenhouse.io/../jobs/123") == ("greenhouse", None, None)

    bad_slug = await client.post(
        "/api/v1/jobs/adapters/target",
        json={"adapter_type": "greenhouse", "company_slug": "../evil"},
    )
    assert bad_slug.status_code == 422

    bad_job_url = await client.post(
        "/api/v1/jobs/manual",
        json={
            "title": "Staff Backend Engineer",
            "company_name": "Acme",
            "source_url": "javascript:alert(1)",
            "raw_description": "Distributed Python and FastAPI backend engineering role.",
        },
    )
    assert bad_job_url.status_code == 422

    bad_recruiter_url = await client.post(
        "/api/v1/recruiters",
        json={
            "full_name": "Jane Doe",
            "title": "Technical Recruiter",
            "company_name": "Acme",
            "linkedin_url": "javascript:alert(document.domain)",
        },
    )
    assert bad_recruiter_url.status_code == 422


@pytest.mark.asyncio
async def test_outreach_html_escaping_and_missing_email_guard(mock_db_session):
    draft = SimpleNamespace(
        id=uuid.uuid4(),
        subject="Original",
        body_markdown="Original body",
        body_html="<div>Original body</div>",
        resume_id=None,
    )
    with patch.object(OutreachService, "get_draft_by_id", new=AsyncMock(return_value=draft)):
        updated = await OutreachService.update_draft(
            mock_db_session,
            draft.id,
            OutreachDraftUpdate(body_markdown="<script>alert('xss')</script>Hello!"),
        )
        assert updated is not None
        assert "<script>" not in updated.body_html
        assert "&lt;script&gt;" in updated.body_html

    draft_no_email = SimpleNamespace(
        id=uuid.uuid4(),
        status="AWAITING_APPROVAL",
        recruiter=SimpleNamespace(full_name="No Email Recruiter", contacts=[]),
        resume_id=None,
        subject="Hello",
        body_markdown="Hi",
        body_html="<div>Hi</div>",
        channel="GMAIL",
        job=SimpleNamespace(pipeline_stage="OUTREACH_DRAFTED"),
    )
    with patch.object(OutreachService, "get_draft_by_id", new=AsyncMock(return_value=draft_no_email)):
        with pytest.raises(ValueError, match="no email contact"):
            await OutreachService.approve_and_send(
                mock_db_session,
                draft_no_email.id,
                OutreachApprovalRequest(approval_notes="Approved"),
            )


@pytest.mark.asyncio
async def test_artifact_download_404_and_safe_sanitized_paths(client: AsyncClient, mock_db_session, tmp_path):
    missing_id = uuid.uuid4()
    res_resume = await client.get(f"/api/v1/jobs/{missing_id}/tailored-resume/download")
    assert res_resume.status_code == 404

    res_dossier = await client.get(f"/api/v1/jobs/{missing_id}/executive-dossier/download")
    assert res_dossier.status_code == 404

    job = SimpleNamespace(
        id=uuid.uuid4(),
        title="Principal Systems Engineer",
        cleaned_description="Python FastAPI PostgreSQL Kafka distributed backend architecture.",
        company=SimpleNamespace(name="../../Evil/Corp"),
    )
    scalars_mock = MagicMock()
    scalars_mock.first.return_value = job
    exec_res = MagicMock()
    exec_res.scalars.return_value = scalars_mock
    mock_db_session.execute = AsyncMock(return_value=exec_res)

    fake_profile = SimpleNamespace(
        skills=[SimpleNamespace(name="Python", years_experience=10.0, proficiency_level="EXPERT", category="Backend")]
    )
    with patch.object(settings, "UPLOAD_DIR", str(tmp_path)), \
         patch("app.services.candidate_service.CandidateService.get_active_profile", new=AsyncMock(return_value=fake_profile)):
        artifacts = await TailoredArtifactService.generate_tailored_artifacts(mock_db_session, job.id)
        dossier = await TailoredArtifactService.generate_executive_dossier_pdf(mock_db_session, job.id, out_dir=str(tmp_path))

        for path_str in (artifacts["resume_pdf_path"], artifacts["cover_letter_path"], dossier["dossier_pdf_path"]):
            abs_out = os.path.abspath(str(tmp_path))
            abs_file = os.path.abspath(path_str)
            assert os.path.commonpath([abs_out, abs_file]) == abs_out
            assert ".." not in os.path.basename(abs_file)
            assert os.path.exists(abs_file)
