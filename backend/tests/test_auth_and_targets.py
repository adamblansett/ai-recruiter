import uuid
import pytest
from httpx import AsyncClient
from unittest.mock import AsyncMock, MagicMock, patch

from app.config import settings
from app.models.user import User


@pytest.mark.asyncio
async def test_google_auth_status(client: AsyncClient):
    response = await client.get("/api/v1/auth/google/status")
    assert response.status_code == 200
    data = response.json()
    assert "is_connected" in data
    assert "scopes" in data


@pytest.mark.asyncio
async def test_google_oauth_url_and_callback_csrf_protection(client: AsyncClient, mock_db_session):
    with patch.object(settings, "GOOGLE_CLIENT_ID", "test-google-client-id"), \
         patch.object(settings, "GOOGLE_CLIENT_SECRET", "test-google-client-secret"):
        # 1. URL endpoint returns auth_url with cryptographically stored CSRF state
        url_resp = await client.get("/api/v1/auth/google/url")
        assert url_resp.status_code == 200
        url_data = url_resp.json()
        assert url_data["status"] == "success"
        csrf_state = url_data["csrf_state"]
        assert csrf_state
        assert f"state={csrf_state}" in url_data["auth_url"]

        # 2. Callback without valid state MUST be rejected (HTTP 400)
        bad_cb = await client.get("/api/v1/auth/google/callback?code=authcode123&state=invalid-state")
        assert bad_cb.status_code == 400
        assert "state" in bad_cb.json()["detail"].lower()

        missing_state_cb = await client.get("/api/v1/auth/google/callback?code=authcode123")
        assert missing_state_cb.status_code == 400

        # 3. Callback with valid state exchanges code via httpx & stores encrypted secret
        mock_user = User(
            id=uuid.uuid4(),
            email="adam@example.com",
            hashed_password="hash",
            full_name="Adam Blansett",
        )
        scalars_mock = MagicMock()
        scalars_mock.first.return_value = mock_user
        exec_res = MagicMock()
        exec_res.scalars.return_value = scalars_mock
        mock_db_session.execute = AsyncMock(return_value=exec_res)

        mock_token_resp = MagicMock(status_code=200)
        mock_token_resp.json.return_value = {
            "access_token": "live-access-token-xyz",
            "refresh_token": "live-refresh-token-xyz",
        }
        mock_httpx_client = AsyncMock()
        mock_httpx_client.__aenter__ = AsyncMock(return_value=mock_httpx_client)
        mock_httpx_client.__aexit__ = AsyncMock(return_value=None)
        mock_httpx_client.post = AsyncMock(return_value=mock_token_resp)

        with patch("app.api.v1.auth.httpx.AsyncClient", return_value=mock_httpx_client):
            good_cb = await client.get(
                f"/api/v1/auth/google/callback?code=authcode123&state={csrf_state}",
                follow_redirects=False,
            )
            assert good_cb.status_code in (302, 307)
            assert "gmail_auth_success=true" in good_cb.headers["location"]
            mock_db_session.add.assert_called_once()
            mock_db_session.commit.assert_awaited()


@pytest.mark.asyncio
async def test_calendar_resolve_conflicts_endpoint(client: AsyncClient):
    res_conflict = await client.post(
        "/api/v1/auth/google/calendar/resolve-conflicts",
        json={
            "proposed_date": "2026-11-24",
            "proposed_time": "09:30 AM",
            "duration_minutes": 30,
            "company_name": "Datadog",
            "recruiter_name": "Elena Rostova",
        },
    )
    assert res_conflict.status_code == 200
    data = res_conflict.json()
    assert data["has_conflict"] is True
    assert "conflict" in data["conflict_reason"].lower()
    assert len(data["recommended_alternative_slots"]) >= 3
    assert "Elena Rostova" in data["email_response_snippet"]

    res_clear = await client.post(
        "/api/v1/auth/google/calendar/resolve-conflicts",
        json={
            "proposed_date": "2026-11-24",
            "proposed_time": "02:00 PM",
            "duration_minutes": 30,
            "company_name": "Anthropic",
        },
    )
    assert res_clear.status_code == 200
    assert res_clear.json()["has_conflict"] is False


@pytest.mark.asyncio
async def test_list_adapters_and_add_target_board(client: AsyncClient):
    info_res = await client.get("/api/v1/jobs/adapters/info")
    assert info_res.status_code == 200
    adapters = info_res.json()
    assert any(a["source_name"] == "greenhouse_api" for a in adapters)

    add_res = await client.post(
        "/api/v1/jobs/adapters/target",
        json={"adapter_type": "greenhouse", "company_slug": "hashicorp"},
    )
    assert add_res.status_code == 200
    assert add_res.json()["status"] == "success"

    info_res2 = await client.get("/api/v1/jobs/adapters/info")
    gh = next(a for a in info_res2.json() if a["source_name"] == "greenhouse_api")
    assert "hashicorp" in gh["target_boards"]
