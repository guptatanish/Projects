from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app.api.deps import extract_client_ip, get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.chat import ChatRequest, ChatResponse
from app.services import chat_service

router = APIRouter(prefix="/chat", tags=["chat"])


def _resolve_rate_limit_key(request: Request, user_id: int | None = None) -> str:
    """Derive a non-spoofable per-user rate-limit key or client IP fallback."""
    if user_id is not None:
        return f"user:{user_id}"
    return f"ip:{extract_client_ip(request)}"


@router.post("", response_model=ChatResponse, status_code=200)
async def post_chat_message(
    request: Request,
    payload: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ChatResponse:
    """Persist text chat messages and return a multi-agent RAG reply."""
    rate_key = _resolve_rate_limit_key(request, user_id=current_user.id)
    disconnected_flag = False

    async def _poll_disconnect() -> bool:
        nonlocal disconnected_flag
        if disconnected_flag:
            return True
        if await request.is_disconnected():
            disconnected_flag = True
        return disconnected_flag

    # Check initial disconnect state before running blocking pipeline in worker thread
    if await request.is_disconnected():
        disconnected_flag = True

    result = await run_in_threadpool(
        lambda: chat_service.send_chat_message(
            db,
            message_text=payload.message,
            conversation_id=payload.conversation_id,
            user_id=current_user.id,
            scope=payload.scope,
            detail_level=payload.detail_level,
            rate_limit_key=rate_key,
            is_disconnected=lambda: disconnected_flag,
        )
    )

    if await request.is_disconnected():
        disconnected_flag = True

    return ChatResponse.model_validate(result)
