from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.middleware.trustedhost import TrustedHostMiddleware

from app.api.v1.router import api_router
from app.config import settings
from app.core.logging import setup_logging


class _PayloadTooLargeError(Exception):
    """Internal signal raised when streamed request bytes exceed MAX_REQUEST_BODY_BYTES."""


class RequestSizeLimitMiddleware:
    """Pure ASGI middleware enforcing request body limits on both Content-Length and chunked streams."""

    def __init__(self, app, max_bytes: int):
        self.app = app
        self.max_bytes = max_bytes

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        for key, value in scope.get("headers", []):
            if key.lower() == b"content-length":
                try:
                    length = int(value.decode("ascii"))
                except (UnicodeDecodeError, ValueError):
                    resp = JSONResponse(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        content={"detail": "Invalid Content-Length header."},
                    )
                    await resp(scope, receive, send)
                    return
                if length < 0:
                    resp = JSONResponse(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        content={"detail": "Invalid Content-Length header."},
                    )
                    await resp(scope, receive, send)
                    return
                if length > self.max_bytes:
                    resp = JSONResponse(
                        status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                        content={
                            "detail": f"Payload too large. Maximum permissible size is {self.max_bytes // (1024 * 1024)}MB."
                        },
                    )
                    await resp(scope, receive, send)
                    return

        total_bytes = 0
        response_started = False
        too_large = False

        async def limited_receive():
            nonlocal total_bytes, too_large
            message = await receive()
            if message["type"] == "http.request":
                total_bytes += len(message.get("body", b""))
                if total_bytes > self.max_bytes:
                    too_large = True
                    raise _PayloadTooLargeError()
            return message

        async def send_wrapper(message):
            nonlocal response_started
            if too_large:
                return
            if message["type"] == "http.response.start":
                response_started = True
            await send(message)

        try:
            await self.app(scope, limited_receive, send_wrapper)
        except _PayloadTooLargeError:
            pass

        if too_large and not response_started:
            resp = JSONResponse(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                content={
                    "detail": f"Payload too large. Maximum permissible size is {self.max_bytes // (1024 * 1024)}MB."
                },
            )
            await resp(scope, receive, send)
        return


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup actions
    setup_logging(debug=settings.DEBUG)
    yield
    # Shutdown actions


app = FastAPI(
    title=settings.APP_NAME,
    description="Intelligent Job Discovery, Recruiter Identification, and Outreach Assistant API",
    version="0.1.0",
    lifespan=lifespan,
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url="/redoc" if settings.DEBUG else None,
)

# 1. Security Headers & Defense-in-Depth Middleware
class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        # Process request
        response: Response = await call_next(request)

        # Inject Defense-in-Depth Security Headers
        if settings.SECURITY_HEADERS_ENABLED:
            response.headers["X-Content-Type-Options"] = "nosniff"
            response.headers["X-Frame-Options"] = "DENY"
            response.headers["X-XSS-Protection"] = "1; mode=block"
            response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
            response.headers["Content-Security-Policy"] = (
                "default-src 'self'; "
                "img-src 'self' data: https:; "
                "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.jsdelivr.net; "
                "style-src 'self' 'unsafe-inline'; "
                "connect-src 'self' http://localhost:* ws://localhost:* https://cdn.jsdelivr.net; "
                "frame-ancestors 'none';"
            )
            response.headers["Permissions-Policy"] = (
                "camera=(self), microphone=(self), geolocation=(), payment=()"
            )

            # Strict Transport Security (HSTS)
            if settings.STRICT_TRANSPORT_SECURITY or request.url.scheme == "https":
                response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains; preload"

            # Remove server banner to obscure fingerprinting
            if "server" in response.headers:
                del response.headers["server"]

        return response


app.add_middleware(RequestSizeLimitMiddleware, max_bytes=settings.MAX_REQUEST_BODY_BYTES)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=settings.ALLOWED_HOSTS)

# 2. CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# 3. Include v1 API router
app.include_router(api_router, prefix=settings.API_V1_PREFIX)


@app.get("/", tags=["Root"])
async def root():
    return {
        "app": settings.APP_NAME,
        "version": "0.1.0",
        "status": "online",
        "docs": "/docs" if settings.DEBUG else "disabled_in_prod",
    }


@app.get("/health", tags=["Root"])
async def simple_health():
    """Simple load balancer health check probe."""
    return {"status": "ok", "app": settings.APP_NAME}
