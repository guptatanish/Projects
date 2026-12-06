from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy.orm import Session

from app.api.deps import extract_client_ip, get_current_user
from app.core.config import settings
from app.core.rate_limit import auth_rate_limiter
from app.core.security import create_access_token, decode_access_token
from app.db.session import get_db
from app.models.user import User
from app.schemas.auth import (
    AuthSessionResponse,
    LoginRequest,
    RegisterRequest,
    UserResponse,
)
from app.services import auth_service


def _set_no_store_headers(response: Response) -> None:
    """Prevent browsers and intermediaries from caching auth responses."""
    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private"
    response.headers["Pragma"] = "no-cache"
    response.headers["Expires"] = "0"


router = APIRouter(
    prefix="/auth",
    tags=["auth"],
    dependencies=[Depends(_set_no_store_headers)],
)


def _set_session_cookie(response: Response, user_id: int, token_version: int = 1) -> None:
    """Attach an HttpOnly JWT session cookie to the HTTP response."""
    token = create_access_token(subject=user_id, token_version=token_version)
    max_age_seconds = max(60, settings.access_token_expire_minutes * 60)
    response.set_cookie(
        key=settings.cookie_name,
        value=token,
        max_age=max_age_seconds,
        expires=max_age_seconds,
        path="/",
        domain=settings.cookie_domain,
        secure=settings.cookie_secure,
        httponly=True,
        samesite=settings.cookie_samesite,
    )


def _clear_session_cookie(response: Response) -> None:
    """Clear the HttpOnly JWT session cookie."""
    response.delete_cookie(
        key=settings.cookie_name,
        path="/",
        domain=settings.cookie_domain,
        secure=settings.cookie_secure,
        httponly=True,
        samesite=settings.cookie_samesite,
    )


@router.post(
    "/register",
    response_model=AuthSessionResponse,
    status_code=201,
)
def register(
    request: Request,
    payload: RegisterRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthSessionResponse:
    """Register a new user and start an HttpOnly cookie session."""
    auth_rate_limiter.check_and_record(f"register:{extract_client_ip(request)}")
    user = auth_service.register_user(
        db,
        email=payload.email,
        full_name=payload.full_name,
        password=payload.password,
    )
    _set_session_cookie(response, user.id, token_version=user.token_version)
    return AuthSessionResponse(
        authenticated=True,
        user=UserResponse.model_validate(user),
    )


@router.post(
    "/login",
    response_model=AuthSessionResponse,
    status_code=200,
)
def login(
    request: Request,
    payload: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthSessionResponse:
    """Authenticate credentials and set an HttpOnly JWT session cookie."""
    auth_rate_limiter.check_and_record(f"login:{extract_client_ip(request)}")
    user = auth_service.authenticate_user(
        db,
        email=payload.email,
        password=payload.password,
    )
    _set_session_cookie(response, user.id, token_version=user.token_version)
    return AuthSessionResponse(
        authenticated=True,
        user=UserResponse.model_validate(user),
    )


@router.post(
    "/logout",
    status_code=200,
)
def logout(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> dict[str, bool]:
    """Revoke active session token server-side and clear the HttpOnly session cookie."""
    raw_token = request.cookies.get(settings.cookie_name)
    if raw_token:
        payload = decode_access_token(raw_token)
        if payload and payload.get("sub"):
            try:
                user_id = int(str(payload["sub"]))
                user = auth_service.get_user_by_id(db, user_id)
                if user is not None:
                    auth_service.revoke_user_sessions(db, user)
            except (TypeError, ValueError):
                pass
    _clear_session_cookie(response)
    return {"authenticated": False}


@router.get(
    "/me",
    response_model=AuthSessionResponse,
    status_code=200,
)
def me(current_user: User = Depends(get_current_user)) -> AuthSessionResponse:
    """Return the currently authenticated user profile."""
    return AuthSessionResponse(
        authenticated=True,
        user=UserResponse.model_validate(current_user),
    )
