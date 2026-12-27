import logging
import re
from typing import Any

from app.core.config import settings
from app.schemas.ui_directive import UiDirectiveBlock, UiRenderDirective
from app.services.gemini_service import gemini_service

logger = logging.getLogger(__name__)

_DIRECTIVE_MODEL = "gemini-3.5-flash-lite"

_UI_DIRECTIVE_SYSTEM_INSTRUCTION = """You are the ui_render_directive agent for Tanish Gupta's portfolio assistant.
Given the user's question and the final synthesized assistant reply, decide whether structured UI blocks will make the answer clearer and scan-friendly.

Rules:
1. You may ONLY use these 5 components:
   - "card": summary highlight, single project/profile spotlight, or concise bulleted key takeaways (items).
   - "data_table": side-by-side comparisons, matrices, or tabular records (columns + rows, where each row matches column count).
   - "stepper": ordered sequences, pipelines, timelines, semesters/stages, or step-by-step flows (steps with label, optional description, optional status).
   - "accordion": expandable FAQ items, multiple distinct subsections, or debugging challenge/solution pairs (sections with concise title <= 120 chars + concise content <= 700 chars).
   - "progress_bar": percentage, GPA/SGPA, benchmark, or completion metrics on a 0-100 numeric scale (metrics with label + numeric float value 0..100 + optional caption).
2. Component Selection Cues:
   - When the user asks for percentages, scores, benchmarks, or progress metrics (or the reply highlights multiple 0-100 metrics), ALWAYS emit a "progress_bar" block. Convert GPAs on a 10-point scale cleanly (e.g. 8.48/10 -> 84.8, 7.6/10 -> 76.0) and use pure numeric floats for `value` (put symbols like ">95%" or "~60%" in `caption`).
   - When the user asks for an expandable, FAQ-style, or debugging challenge/solution breakdown across multiple items, ALWAYS emit an "accordion" block with 2 to 6 concise sections.
   - When the user asks for a step-by-step flow or pipeline walkthrough, prefer "stepper".
   - When the user asks for a side-by-side comparison table, prefer "data_table".
3. Strict Grounding: Extract ONLY facts already stated in the assistant reply. Never invent facts, numbers, or claims absent from the reply.
4. Restraint: Emit at most 2 blocks (usually 1 is best). If the reply is brief, conversational, or doesn't naturally fit one of the 5 components, return should_render=false and blocks=[].
5. Populate ONLY the fields relevant to each block's `component` type and keep text concise.
"""


def _clip(value: Any, max_len: int) -> str:
    text = " ".join(str(value or "").strip().split())
    if len(text) <= max_len:
        return text
    return f"{text[: max(1, max_len - 3)].rstrip()}..."


def _parse_percent(raw_val: Any) -> float | None:
    if isinstance(raw_val, (int, float)):
        num = float(raw_val)
    else:
        match = re.search(r"-?\d+(?:\.\d+)?", str(raw_val or ""))
        if not match:
            return None
        num = float(match.group(0))
    if 0.0 < num <= 10.0 and "/" in str(raw_val or "") and "/10" in str(raw_val or ""):
        num *= 10.0
    return max(0.0, min(100.0, round(num, 2)))


def _normalize_raw_directive(raw_obj: Any) -> dict[str, Any]:
    """Clamp lengths, slice list bounds, and coerce metric numbers before Pydantic validation."""
    data = raw_obj.model_dump() if hasattr(raw_obj, "model_dump") else (dict(raw_obj) if isinstance(raw_obj, dict) else {})
    should_render = bool(data.get("should_render", False))
    summary_title = _clip(data.get("summary_title"), 140) if data.get("summary_title") else None

    raw_blocks = data.get("blocks")
    norm_blocks: list[dict[str, Any]] = []
    if isinstance(raw_blocks, list):
        for b in raw_blocks[:2]:
            if not isinstance(b, dict):
                continue
            comp = str(b.get("component") or "").strip().lower()
            if comp not in {"accordion", "card", "data_table", "progress_bar", "stepper"}:
                continue
            title = _clip(b.get("title") or "Overview", 160)
            subtitle = _clip(b.get("subtitle"), 240) if b.get("subtitle") else None
            badge = _clip(b.get("badge"), 60) if b.get("badge") else None

            items = [_clip(x, 220) for x in (b.get("items") or []) if str(x or "").strip()][:8]
            columns = [_clip(c, 80) for c in (b.get("columns") or []) if str(c or "").strip()][:6]
            rows: list[list[str]] = []
            for r in (b.get("rows") or [])[:10]:
                if isinstance(r, list):
                    rows.append([_clip(cell, 200) for cell in r[:6]])

            steps: list[dict[str, Any]] = []
            for s in (b.get("steps") or [])[:8]:
                if not isinstance(s, dict):
                    continue
                lbl = _clip(s.get("label"), 120)
                if not lbl:
                    continue
                st = str(s.get("status") or "").strip().lower()
                status_val = st if st in {"completed", "current", "upcoming"} else None
                steps.append(
                    {
                        "label": lbl,
                        "description": _clip(s.get("description"), 240) if s.get("description") else None,
                        "status": status_val,
                    }
                )

            sections: list[dict[str, Any]] = []
            for sec in (b.get("sections") or [])[:6]:
                if not isinstance(sec, dict):
                    continue
                stitle = _clip(sec.get("title"), 140)
                scontent = _clip(sec.get("content"), 880)
                if stitle and scontent:
                    sections.append({"title": stitle, "content": scontent})

            metrics: list[dict[str, Any]] = []
            for m in (b.get("metrics") or [])[:6]:
                if not isinstance(m, dict):
                    continue
                mlabel = _clip(m.get("label"), 120)
                mval = _parse_percent(m.get("value"))
                if mlabel and mval is not None:
                    metrics.append(
                        {
                            "label": mlabel,
                            "value": mval,
                            "caption": _clip(m.get("caption"), 160) if m.get("caption") else None,
                        }
                    )

            norm_blocks.append(
                {
                    "component": comp,
                    "title": title,
                    "subtitle": subtitle,
                    "badge": badge,
                    "items": items,
                    "columns": columns,
                    "rows": rows,
                    "steps": steps,
                    "sections": sections,
                    "metrics": metrics,
                }
            )

    return {
        "should_render": should_render,
        "summary_title": summary_title,
        "blocks": norm_blocks,
    }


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
    """Inspect the final assistant reply and emit a validated UI directive or None."""
    if (route_intent or "").strip().lower() == "greeting":
        return None

    clean_reply = (assistant_reply or "").strip()
    if len(clean_reply) < 120:
        return None

    router_model = (settings.gemini_router_model or _DIRECTIVE_MODEL).strip() or _DIRECTIVE_MODEL
    directive_timeout_ms = min(gemini_service.timeout_ms, 20_000)

    prompt = (
        f"User Query:\n{(user_message or '').strip()}\n\n"
        f"Detected Intent: {route_intent or 'general'} | Detail Level: {detail_level or 'default'}\n\n"
        f"Final Assistant Reply:\n{clean_reply[:6000]}"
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
        normalized = _normalize_raw_directive(raw_obj)
        validated = UiRenderDirective.model_validate(normalized)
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
