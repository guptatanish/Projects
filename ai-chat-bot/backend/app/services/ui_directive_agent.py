import logging
from typing import Any

from app.core.config import settings
from app.schemas.ui_directive import UiDirectiveBlock, UiRenderDirective
from app.services.gemini_service import gemini_service

logger = logging.getLogger(__name__)

_DIRECTIVE_MODEL = "gemini-3.5-flash-lite"

_UI_DIRECTIVE_SYSTEM_INSTRUCTION = """You are the ui_render_directive agent for Tanish Gupta's portfolio assistant.
Given the user's question and the final synthesized assistant reply, decide whether structured enterprise-ui blocks will make the answer clearer and scan-friendly.

Rules:
1. You may ONLY use these 5 components:
   - "card": summary highlight, single project/profile spotlight, or concise bulleted key takeaways (items).
   - "data_table": side-by-side comparisons, matrices, or tabular records (columns + rows, where each row matches column count).
   - "stepper": ordered sequences, timelines, semesters/stages, or step-by-step flows (steps with label, optional description, optional status).
   - "accordion": multiple distinct subsections, deep-dive topics, or challenge/solution pairs (sections with title + content).
   - "progress_bar": percentage/score/completion metrics on a 0-100 scale (metrics with label + value 0..100 + optional caption).
2. Strict Grounding: Extract ONLY facts already stated in the assistant reply. Never invent facts, numbers, or claims absent from the reply.
3. Restraint: Emit at most 2 blocks (usually 1 is best). If the reply is brief, conversational, or doesn't naturally fit one of the 5 components, return should_render=false and blocks=[].
4. Populate ONLY the fields relevant to each block's `component` type and keep cell/item text concise.
"""


def _sanitize_block(raw_block: UiDirectiveBlock) -> UiDirectiveBlock | None:
    """Ensure a directive block actually contains usable content for its component type."""
    comp = raw_block.component
    if comp == "card":
        clean_items = [x.strip() for x in raw_block.items if x and x.strip()]
        if not clean_items and not raw_block.subtitle:
            return None
        return raw_block.model_copy(
            update={
                "items": clean_items[:8],
                "columns": [],
                "rows": [],
                "steps": [],
                "sections": [],
                "metrics": [],
            }
        )

    if comp == "data_table":
        cols = [c.strip() for c in raw_block.columns if c and c.strip()]
        if not cols:
            return None
        clean_rows: list[list[str]] = []
        for r in raw_block.rows[:10]:
            cells = [str(cell).strip() for cell in r[: len(cols)]]
            if any(cells):
                padded = cells + [""] * max(0, len(cols) - len(cells))
                clean_rows.append(padded[: len(cols)])
        if not clean_rows:
            return None
        return raw_block.model_copy(
            update={
                "columns": cols[:6],
                "rows": clean_rows,
                "items": [],
                "steps": [],
                "sections": [],
                "metrics": [],
            }
        )

    if comp == "stepper":
        clean_steps = [
            s for s in raw_block.steps[:8] if s.label and s.label.strip()
        ]
        if len(clean_steps) < 2:
            return None
        return raw_block.model_copy(
            update={
                "steps": clean_steps,
                "items": [],
                "columns": [],
                "rows": [],
                "sections": [],
                "metrics": [],
            }
        )

    if comp == "accordion":
        clean_secs = [
            sec for sec in raw_block.sections[:6] if sec.title.strip() and sec.content.strip()
        ]
        if len(clean_secs) < 2:
            return None
        return raw_block.model_copy(
            update={
                "sections": clean_secs,
                "items": [],
                "columns": [],
                "rows": [],
                "steps": [],
                "metrics": [],
            }
        )

    if comp == "progress_bar":
        clean_metrics = [
            m for m in raw_block.metrics[:6] if m.label and m.label.strip()
        ]
        if not clean_metrics:
            return None
        return raw_block.model_copy(
            update={
                "metrics": clean_metrics,
                "items": [],
                "columns": [],
                "rows": [],
                "steps": [],
                "sections": [],
            }
        )

    return None


def generate_ui_render_directive(
    *,
    user_message: str,
    assistant_reply: str,
    route_intent: str | None = None,
    detail_level: str | None = None,
) -> dict[str, Any] | None:
    """Inspect the final assistant reply and emit a validated enterprise-ui directive or None."""
    if (route_intent or "").strip().lower() == "greeting":
        return None

    clean_reply = (assistant_reply or "").strip()
    if len(clean_reply) < 120:
        return None

    router_model = (settings.gemini_router_model or _DIRECTIVE_MODEL).strip() or _DIRECTIVE_MODEL
    directive_timeout_ms = min(gemini_service.timeout_ms, 15_000)

    prompt = (
        f"User Query:\n{(user_message or '').strip()}\n\n"
        f"Detected Intent: {route_intent or 'general'} | Detail Level: {detail_level or 'default'}\n\n"
        f"Final Assistant Reply:\n{clean_reply[:4500]}"
    )

    try:
        raw_obj = gemini_service.generate_structured_json(
            model=router_model,
            system_instruction=_UI_DIRECTIVE_SYSTEM_INSTRUCTION,
            prompt=prompt,
            response_schema=UiRenderDirective,
            temperature=0.1,
            timeout_ms=directive_timeout_ms,
        )
        validated = UiRenderDirective.model_validate(raw_obj)
    except Exception as exc:
        logger.warning("ui_render_directive agent skipped due to error: %s", exc)
        return None

    if not validated.should_render or not validated.blocks:
        return None

    valid_blocks: list[UiDirectiveBlock] = []
    for blk in validated.blocks[:2]:
        cleaned = _sanitize_block(blk)
        if cleaned is not None:
            valid_blocks.append(cleaned)

    if not valid_blocks:
        return None

    final_directive = validated.model_copy(
        update={
            "should_render": True,
            "blocks": valid_blocks,
        }
    )
    return final_directive.model_dump()
