from unittest.mock import patch
import pytest
from httpx import AsyncClient
from jose import jwt

from app.config import Settings, settings
from app.core import security
from app.core.security import (
    JWT_AUDIENCE,
    JWT_ISSUER,
    create_access_token,
    decode_access_token,
    decrypt_secret,
    encrypt_secret,
    generate_csrf_state,
    get_password_hash,
    is_safe_redirect_url,
    is_token_revoked,
    revoke_token,
    sanitize_filename,
    sanitize_input,
    validate_http_url,
    verify_csrf_state,
    verify_password,
)


def test_password_hashing():
    password = "SuperSecureCandidatePassword2026!"
    hashed = get_password_hash(password)
    assert hashed != password
    assert verify_password(password, hashed) is True
    assert verify_password("WrongPassword!", hashed) is False


def test_encryption_and_decryption_aes_gcm():
    secret_text = "ya29.a0AfH6SMD-google-refresh-token-secret-12345"
    encrypted_bytes = encrypt_secret(secret_text)

    # Must not contain plain text
    assert secret_text.encode("utf-8") not in encrypted_bytes

    # Decrypt and verify equality
    decrypted_text = decrypt_secret(encrypted_bytes)
    assert decrypted_text == secret_text


def test_encryption_tamper_detection():
    secret_text = "sensitive_api_key_sk_live_99999"
    encrypted_bytes = bytearray(encrypt_secret(secret_text))

    # Tamper with the ciphertext/tag
    encrypted_bytes[-1] ^= 0x01

    with pytest.raises(Exception):
        decrypt_secret(bytes(encrypted_bytes))


def test_create_and_decode_access_token():
    subject = "user-uuid-1234"
    token = create_access_token(subject)
    assert token is not None

    payload = jwt.decode(
        token,
        settings.SECRET_KEY,
        algorithms=["HS256"],
        audience=JWT_AUDIENCE,
        issuer=JWT_ISSUER,
    )
    assert payload["sub"] == subject
    assert payload["iss"] == JWT_ISSUER
    assert payload["aud"] == JWT_AUDIENCE
    assert "exp" in payload
    assert "jti" in payload

    decoded = decode_access_token(token)
    assert decoded["sub"] == subject
    assert decoded["jti"] == payload["jti"]


def test_token_revocation():
    token = create_access_token("candidate-revoke-test")
    claims = decode_access_token(token)
    jti = claims["jti"]

    assert is_token_revoked(jti) is False
    revoke_token(jti)
    assert is_token_revoked(jti) is True

    with pytest.raises(ValueError, match="revoked"):
        decode_access_token(token)


def test_sanitize_input_blocks_xss_and_control_chars():
    dirty = "<script>alert('xss')</script>Safe text<iframe src='http://evil.com'></iframe> javascript:void(0) onload=bad()\x00\x07"
    cleaned = sanitize_input(dirty)
    assert "<script>" not in cleaned.lower()
    assert "<iframe" not in cleaned.lower()
    assert "javascript:" not in cleaned.lower()
    assert "onload=" not in cleaned.lower()
    assert "\x00" not in cleaned
    assert "\x07" not in cleaned
    assert "Safe text" in cleaned


def test_csrf_state_and_safe_redirects():
    state = generate_csrf_state()
    assert len(state) >= 24
    assert verify_csrf_state(state, state) is True
    assert verify_csrf_state(state, "tampered-state") is False
    assert verify_csrf_state("", state) is False

    assert is_safe_redirect_url("/profile?gmail_auth_success=true") is True
    assert is_safe_redirect_url("//evil.com/phish") is False
    assert is_safe_redirect_url("https://evil.com/phish") is False
    assert is_safe_redirect_url("http://localhost:5173/profile", allowed_hosts=["localhost"]) is True


@pytest.mark.asyncio
async def test_security_headers_and_body_size_limit(client: AsyncClient):
    res = await client.get("/health")
    assert res.status_code == 200
    assert res.headers.get("x-content-type-options") == "nosniff"
    assert res.headers.get("x-frame-options") == "DENY"
    assert res.headers.get("referrer-policy") == "strict-origin-when-cross-origin"
    csp = res.headers.get("content-security-policy", "")
    assert "default-src 'self'" in csp
    assert "frame-ancestors 'none'" in csp
    assert "server" not in res.headers

    # Oversized Content-Length should be rejected cleanly with HTTP 413
    oversized = await client.post(
        "/api/v1/offers/evaluate",
        headers={"Content-Length": str(settings.MAX_REQUEST_BODY_BYTES + 1024)},
        json={},
    )
    assert oversized.status_code == 413


def test_hardened_redirect_filename_and_url_validators():
    assert is_safe_redirect_url("javascript://localhost/%0aalert(1)", allowed_hosts=["localhost"]) is False
    assert is_safe_redirect_url("/\\evil.com") is False
    assert is_safe_redirect_url("https://LOCALHOST/profile", allowed_hosts=["localhost"]) is True

    assert "/" not in sanitize_filename("../../etc/passwd")
    assert ".." not in sanitize_filename("../../etc/passwd")
    assert sanitize_filename("..") == "file"

    assert validate_http_url("https://example.com/jobs/1") == "https://example.com/jobs/1"
    assert validate_http_url("   ") is None
    with pytest.raises(ValueError):
        validate_http_url("javascript:alert(1)")
    with pytest.raises(ValueError):
        validate_http_url("https://example.com/bad url")


def test_stdlib_crypto_and_jwt_fallback_hardening():
    plaintext = "A" * 96
    with patch.object(security, "AESGCM", None):
        encrypted = encrypt_secret(plaintext)
        cipher_only = encrypted[16:-16]
        assert len(cipher_only) == 96
        # Non-repeating keystream blocks for identical plaintext bytes
        assert cipher_only[:32] != cipher_only[32:64]
        assert cipher_only[32:64] != cipher_only[64:96]
        assert decrypt_secret(encrypted) == plaintext

    with patch.object(security, "jwt", None):
        valid_token = create_access_token("fallback-user")
        assert decode_access_token(valid_token)["sub"] == "fallback-user"

        wrong_alg = jwt.encode(
            {"sub": "x", "iss": JWT_ISSUER, "aud": JWT_AUDIENCE, "exp": 9999999999},
            settings.SECRET_KEY,
            algorithm="HS384",
        )
        with pytest.raises(ValueError, match="algorithm"):
            decode_access_token(wrong_alg)

        wrong_iss = jwt.encode(
            {"sub": "x", "iss": "evil-issuer", "aud": JWT_AUDIENCE, "exp": 9999999999},
            settings.SECRET_KEY,
            algorithm="HS256",
        )
        with pytest.raises(ValueError, match="issuer"):
            decode_access_token(wrong_iss)


def test_production_config_enforces_encryption_key_and_allowed_hosts(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    with pytest.raises(ValueError, match="ENCRYPTION_KEY"):
        Settings(
            SECRET_KEY="prod-super-strong-secret-key-at-least-32-chars",
            ENCRYPTION_KEY="0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
            ALLOWED_HOSTS=["api.example.com"],
            CORS_ORIGINS=["https://app.example.com"],
        )

    with pytest.raises(ValueError, match="ALLOWED_HOSTS"):
        Settings(
            SECRET_KEY="prod-super-strong-secret-key-at-least-32-chars",
            ENCRYPTION_KEY="custom-prod-encryption-key-at-least-32-chars",
            ALLOWED_HOSTS=["*"],
            CORS_ORIGINS=["https://app.example.com"],
        )


@pytest.mark.asyncio
async def test_malformed_content_length_and_streaming_body_limit(client: AsyncClient):
    bad_len = await client.post(
        "/api/v1/offers/evaluate",
        headers={"Content-Length": "not-a-number"},
        content=b"{}",
    )
    assert bad_len.status_code == 400

    async def oversized_stream():
        chunk = b"x" * (1024 * 1024)
        for _ in range(6):
            yield chunk

    streamed = await client.post(
        "/api/v1/offers/evaluate",
        headers={"Content-Type": "application/json"},
        content=oversized_stream(),
    )
    assert streamed.status_code == 413
