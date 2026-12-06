import secrets
from fastapi.testclient import TestClient
from sqlalchemy import delete

from app.core.config import Settings
from app.core.rate_limit import auth_rate_limiter, chat_rate_limiter
from app.db.session import SessionLocal
from app.main import app, create_app
from app.models.conversation import Conversation
from app.models.user import User


def test_production_config_guards_and_docs_disabled():
    try:
        Settings(
            environment="production",
            jwt_secret_key="dev-only-change-me-in-production-secret-key",
            cookie_secure=True,
        )
        raise AssertionError("Expected weak JWT secret to fail in production")
    except ValueError:
        pass

    try:
        Settings(
            environment="production",
            jwt_secret_key=secrets.token_urlsafe(32),
            cookie_secure=False,
        )
        raise AssertionError("Expected COOKIE_SECURE=False to fail in production")
    except ValueError:
        pass

    prod_cfg = Settings(
        environment="production",
        jwt_secret_key=secrets.token_urlsafe(32),
        cookie_secure=True,
        cookie_samesite="lax",
    )
    from app import main as main_mod
    old_settings = main_mod.settings
    try:
        main_mod.settings = prod_cfg
        locked_app = create_app()
        with TestClient(locked_app) as c:
            assert c.get("/docs").status_code == 404
            assert c.get("/openapi.json").status_code == 404
    finally:
        main_mod.settings = old_settings


def test_auth_lifecycle_logout_revocation_csrf_headers_and_ownership():
    auth_rate_limiter.reset()
    chat_rate_limiter.reset()
    suffix = secrets.token_hex(4)
    email_a = f"user_a_{suffix}@example.com"
    email_b = f"user_b_{suffix}@example.com"
    pwd = "StrongTestPassword123!"
    conv_id = None

    try:
        with TestClient(app) as client:
            # Health check
            r_health = client.get("/api/health")
            assert r_health.status_code == 200
            assert r_health.json()["status"] == "ok"
            assert r_health.json()["database"] == "reachable"
            assert "x-request-id" in r_health.headers
            assert r_health.headers.get("x-content-type-options") == "nosniff"
            assert r_health.headers.get("x-frame-options") == "DENY"

            # Register User A
            r_reg = client.post(
                "/api/auth/register",
                json={"email": email_a, "full_name": "User A", "password": pwd},
            )
            assert r_reg.status_code == 201
            assert "no-store" in (r_reg.headers.get("cache-control") or "")
            assert client.get("/api/auth/me").status_code == 200

            # Disallowed Origin on mutation returns 403 CSRF_ORIGIN_REJECTED
            r_csrf = client.post(
                "/api/conversations",
                json={"title": "Blocked"},
                headers={"Origin": "https://malicious.example.com"},
            )
            assert r_csrf.status_code == 403
            assert r_csrf.json()["error"]["code"] == "CSRF_ORIGIN_REJECTED"

            # Create conversation owned by User A
            r_conv = client.post("/api/conversations", json={"title": "User A Thread"})
            assert r_conv.status_code == 201
            conv_id = r_conv.json()["id"]

            # Logout revokes token_version server-side so cookie cannot access /api/auth/me
            r_out = client.post("/api/auth/logout")
            assert r_out.status_code == 200
            assert client.get("/api/auth/me").status_code == 401

            # Uniform 401 error message for unknown email vs wrong password
            r_unk = client.post(
                "/api/auth/login",
                json={"email": f"ghost_{suffix}@example.com", "password": pwd},
            )
            r_bad = client.post(
                "/api/auth/login",
                json={"email": email_a, "password": "WrongPassword999!"},
            )
            assert r_unk.status_code == 401 and r_bad.status_code == 401
            assert r_unk.json()["error"]["message"] == r_bad.json()["error"]["message"]

            # Login User A again and confirm new token_version works
            r_login_a = client.post(
                "/api/auth/login",
                json={"email": email_a, "password": pwd},
            )
            assert r_login_a.status_code == 200
            assert client.get("/api/auth/me").status_code == 200

            # Register User B and verify cross-user 403 IDOR guard on User A conversation
            r_reg_b = client.post(
                "/api/auth/register",
                json={"email": email_b, "full_name": "User B", "password": pwd},
            )
            assert r_reg_b.status_code == 201
            r_idor = client.get(f"/api/conversations/{conv_id}")
            assert r_idor.status_code == 403
    finally:
        auth_rate_limiter.reset()
        chat_rate_limiter.reset()
        with SessionLocal() as db:
            if conv_id is not None:
                db.execute(delete(Conversation).where(Conversation.id == conv_id))
            db.execute(delete(User).where(User.email.in_([email_a, email_b])))
            db.commit()


def test_rate_limiter_emits_retry_after_header():
    from app.core.rate_limit import InMemoryRateLimiter
    from app.main import create_app

    lim = InMemoryRateLimiter(max_requests_per_minute=1, max_requests_per_day=10)
    from app.api.routes import auth as auth_mod
    orig_limiter = auth_mod.auth_rate_limiter
    test_app = create_app()
    auth_mod.auth_rate_limiter = lim
    try:
        with TestClient(test_app) as c:
            r1 = c.post(
                "/api/auth/login",
                json={"email": "nobody@example.com", "password": "password123"},
            )
            assert r1.status_code == 401
            r2 = c.post(
                "/api/auth/login",
                json={"email": "nobody@example.com", "password": "password123"},
            )
            assert r2.status_code == 429
            retry_after = r2.headers.get("retry-after")
            assert retry_after is not None and int(retry_after) >= 1
    finally:
        auth_mod.auth_rate_limiter = orig_limiter
