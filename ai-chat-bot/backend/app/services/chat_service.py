from datetime import datetime, timezone
from collections.abc import Callable
import logging

from sqlalchemy.orm import Session

from app.api.deps import ensure_conversation_owner
from app.core.config import settings
from app.core.errors import AppError
from app.core.rate_limit import chat_rate_limiter
from app.models.conversation import Conversation
from app.models.message import Message
from app.services import conversation_service
from app.services.agent_pipeline import run_multi_agent_pipeline

logger = logging.getLogger(__name__)


def _build_default_title(message_text: str) -> str:
    """Derive a concise conversation title from the opening user prompt."""
    single_line = " ".join(message_text.strip().split())
    if len(single_line) <= 60:
        return single_line
    return f"{single_line[:57].rstrip()}..."


def send_chat_message(
    db: Session,
    *,
    message_text: str,
    conversation_id: int | None = None,
    user_id: int | None = None,
    scope: str | None = None,
    detail_level: str | None = None,
    history_limit: int | None = None,
    history_max_chars: int | None = None,
    rate_limit_key: str = "default",
    is_disconnected: Any = None,
) -> dict[str, object]:
    """Persist user and assistant text messages via the lean multi-agent RAG pipeline."""
    existing_conversation: Conversation | None = None
    if conversation_id is not None:
        existing_conversation = conversation_service.get_conversation_by_id(
            db,
            conversation_id,
            with_messages=False,
        )
        if existing_conversation is None:
            raise AppError(
                code="CONVERSATION_NOT_FOUND",
                message=f"Conversation {conversation_id} was not found.",
                status_code=404,
            )
        if user_id is not None:
            ensure_conversation_owner(existing_conversation, user_id)

    chat_rate_limiter.check_and_record(rate_limit_key)

    if existing_conversation is None:
        conversation = Conversation(
            title=_build_default_title(message_text)[:200],
            user_id=user_id,
        )
        db.add(conversation)
        db.commit()
        db.refresh(conversation)
    else:
        conversation = existing_conversation

    effective_limit = (
        settings.history_message_limit if history_limit is None else history_limit
    )
    effective_max_chars = (
        settings.history_max_chars if history_max_chars is None else history_max_chars
    )

    prior_messages = conversation_service.get_recent_messages(
        db,
        conversation.id,
        limit=effective_limit,
        max_chars=effective_max_chars,
    )
    conversation_history = [
        {"role": msg.role, "content": msg.content}
        for msg in prior_messages
    ]

    user_message = Message(
        conversation_id=conversation.id,
        role="user",
        content=message_text,
        model=None,
    )
    db.add(user_message)
    if conversation.title == "New Chat":
        conversation.title = _build_default_title(message_text)[:200]
    conversation.updated_at = datetime.now(timezone.utc)
    db.commit()

    if is_disconnected and is_disconnected():
        logger.info("Client disconnected before pipeline run on conversation %s", conversation.id)
        raise AppError(
            code="CLIENT_DISCONNECTED",
            message="Client disconnected before response generation completed.",
            status_code=499,
        )

    pipeline_result = run_multi_agent_pipeline(
        db,
        message_text=message_text,
        conversation_history=conversation_history,
        scope=scope,
        detail_level=detail_level,
    )

    if is_disconnected and is_disconnected():
        logger.info("Client disconnected before persisting assistant reply on conversation %s", conversation.id)
        raise AppError(
            code="CLIENT_DISCONNECTED",
            message="Client disconnected before response persistence completed.",
            status_code=499,
        )

    reply_text = str(pipeline_result["reply"])
    model_used = str(pipeline_result["model"])
    mode_used = str(pipeline_result.get("mode") or "multi_agent_rag")
    sources = list(pipeline_result.get("sources") or [])
    hero_type = pipeline_result.get("hero_type")
    hero_data = pipeline_result.get("hero_data")
    cached_flag = bool(pipeline_result.get("cached", False))
    ui_render_directive = pipeline_result.get("ui_render_directive")
    token_usage = pipeline_result.get("token_usage")
    finish_reason = pipeline_result.get("finish_reason")

    metadata_payload = {
        "mode": mode_used,
        "sources": sources,
        "hero_type": hero_type,
        "hero_data": hero_data,
        "cached": cached_flag,
        "ui_render_directive": ui_render_directive,
        "finish_reason": finish_reason,
    }

    assistant_message = Message(
        conversation_id=conversation.id,
        role="assistant",
        content=reply_text,
        model=model_used,
        response_metadata=metadata_payload,
    )
    db.add(assistant_message)
    conversation.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(assistant_message)

    return {
        "conversation_id": conversation.id,
        "message_id": assistant_message.id,
        "reply": reply_text,
        "role": "assistant",
        "mode": mode_used,
        "model": model_used,
        "sources": sources,
        "hero_type": hero_type,
        "hero_data": hero_data,
        "cached": cached_flag,
        "ui_render_directive": ui_render_directive,
        "token_usage": token_usage,
        "finish_reason": finish_reason,
    }
