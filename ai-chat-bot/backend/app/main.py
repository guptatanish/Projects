from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
import json
import logging
import re
import time
import uuid

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.api.routes.auth import router as auth_router
from app.api.routes.chat import router as chat_router
from app.api.routes.conversations import router as conversations_router
from app.core.config import settings
from app.core.errors import register_exception_handlers
from app.db.session import engine
from app.utils.response import build_error_payload, json_success

logger = logging.getLogger("app.request")
_MUTATING_METHODS = {"POST", "PUT", "PATCH", "DELETE"}


def _check_database_health() -> bool:
    """Verify PostgreSQL connectivity with a lightweight SELECT 1 query."""
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except Exception:
        return False


def _is_allowed_origin(origin: str) -> bool:
    """Check if an Origin header matches configured CORS origins or optional regex."""
    cleaned = origin.strip().rstrip("/")
    if not cleaned:
        return False
    allowed = {o.strip().rstrip("/") for o in settings.cors_origins_list if o.strip()}
    if cleaned in allowed:
        return True
    if settings.cors_origin_regex:
        try:
            if re.match(settings.cors_origin_regex, cleaned):
                return True
        except re.error:
            return False
    return False


@asynccontextmanager
async def _lifespan(_: FastAPI) -> AsyncIterator[None]:
    """Manage application startup and clean database pool disposal on shutdown."""
    try:
        yield
    finally:
        engine.dispose()


def create_app() -> FastAPI:
    """Create and configure the FastAPI application."""
    docs_disabled = settings.is_production
    application = FastAPI(
        title=settings.app_name,
        version="0.1.0",
        lifespan=_lifespan,
        docs_url=None if docs_disabled else "/docs",
        redoc_url=None if docs_disabled else "/redoc",
        openapi_url=None if docs_disabled else "/openapi.json",
    )

    cors_kwargs: dict[str, object] = {
        "allow_origins": settings.cors_origins_list,
        "allow_credentials": True,
        "allow_methods": ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        "allow_headers": ["Content-Type", "X-Requested-With", "X-Request-ID"],
        "expose_headers": ["Retry-After", "X-Request-ID"],
    }
    if settings.cors_origin_regex:
        cors_kwargs["allow_origin_regex"] = settings.cors_origin_regex

    auth_prefix = f"{settings.api_v1_prefix}/auth"

    @application.middleware("http")
    async def _hardening_middleware(request: Request, call_next):
        start_mono = time.monotonic()
        incoming_req_id = (request.headers.get("x-request-id") or "").strip()
        req_id = incoming_req_id[:64] if incoming_req_id else uuid.uuid4().hex[:16]
        request.state.request_id = req_id

        # Origin CSRF check on state-changing requests when Origin header is present
        if request.method.upper() in _MUTATING_METHODS:
            origin = request.headers.get("origin")
            if origin and not _is_allowed_origin(origin):
                resp = JSONResponse(
                    status_code=403,
                    content=build_error_payload(
                        "CSRF_ORIGIN_REJECTED",
                        "Request origin is not permitted.",
                    ),
                )
                resp.headers["X-Request-ID"] = req_id
                resp.headers["X-Content-Type-Options"] = "nosniff"
                resp.headers["X-Frame-Options"] = "DENY"
                resp.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
                return resp

        response = await call_next(request)

        if request.url.path.startswith(auth_prefix):
            response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private"
            response.headers["Pragma"] = "no-cache"
            response.headers["Expires"] = "0"

        response.headers["X-Request-ID"] = req_id
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
        if settings.is_production:
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"

        elapsed_ms = round((time.monotonic() - start_mono) * 1000.0, 2)
        logger.info(
            json.dumps(
                {
                    "event": "http_request",
                    "request_id": req_id,
                    "method": request.method,
                    "path": request.url.path,
                    "status": response.status_code,
                    "duration_ms": elapsed_ms,
                }
            )
        )
        return response

    application.add_middleware(
        CORSMiddleware,
        **cors_kwargs,
    )

    register_exception_handlers(application)

    @application.get("/", tags=["health"])
    def root_health():
        """Lightweight root endpoint for platform health checks."""
        db_ok = _check_database_health()
        return json_success(
            {
                "status": "ok" if db_ok else "degraded",
                "service": settings.app_name,
                "environment": settings.environment,
                "database": "reachable" if db_ok else "unreachable",
            }
        )

    @application.get(f"{settings.api_v1_prefix}/health", tags=["health"])
    def health_check():
        """API v1 health check with database status."""
        db_ok = _check_database_health()
        return json_success(
            {
                "status": "ok" if db_ok else "degraded",
                "service": settings.app_name,
                "environment": settings.environment,
                "database": "reachable" if db_ok else "unreachable",
                "phase": 10,
            }
        )

    application.include_router(auth_router, prefix=settings.api_v1_prefix)
    application.include_router(chat_router, prefix=settings.api_v1_prefix)
    application.include_router(conversations_router, prefix=settings.api_v1_prefix)

    return application


app = create_app()
