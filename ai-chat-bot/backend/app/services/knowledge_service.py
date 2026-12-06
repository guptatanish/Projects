import re
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.data.profile_knowledge import PROFILE_KNOWLEDGE_CHUNKS
from app.models.knowledge_chunk import KnowledgeChunk
from app.services.chunking_service import load_markdown_chunks
from app.services.gemini_service import gemini_service

MAX_COSINE_DISTANCE = 0.78
_TOKEN_RE = re.compile(r"[a-z0-9_./-]{3,}")


def get_source_knowledge_items() -> list[dict[str, object]]:
    """Return knowledge chunks from Markdown files in backend/knowledge/, or fallback defaults."""
    md_chunks = load_markdown_chunks()
    if md_chunks:
        return md_chunks
    return list(PROFILE_KNOWLEDGE_CHUNKS)


def seed_profile_knowledge(db: Session, *, force_reembed: bool = False) -> int:
    """Idempotently sync knowledge chunks from backend/knowledge/*.md into pgvector."""
    items = get_source_knowledge_items()
    existing_rows = {
        (row.source_key, row.chunk_index): row
        for row in db.scalars(select(KnowledgeChunk)).all()
    }

    pending_chunks: list[tuple[dict[str, object], KnowledgeChunk | None]] = []
    desired_keys: set[tuple[str, int]] = set()

    for item in items:
        source_key = str(item["source_key"])
        chunk_index = int(item["chunk_index"])
        title = str(item["title"])
        section = str(item["section"])
        content = str(item["content"])
        key = (source_key, chunk_index)
        desired_keys.add(key)

        existing = existing_rows.get(key)
        content_changed = existing is not None and (
            existing.content != content
            or existing.title != title
            or existing.section != section
        )
        if existing is None or force_reembed or content_changed:
            pending_chunks.append((item, existing))

    stale_keys = [k for k in existing_rows if k not in desired_keys]
    if stale_keys:
        for s_key, s_idx in stale_keys:
            db.execute(
                delete(KnowledgeChunk).where(
                    KnowledgeChunk.source_key == s_key,
                    KnowledgeChunk.chunk_index == s_idx,
                )
            )

    if pending_chunks:
        texts_to_embed = [str(item["content"]) for item, _ in pending_chunks]
        vectors = gemini_service.embed_texts(
            texts_to_embed,
            task_type="RETRIEVAL_DOCUMENT",
        )

        for (item, existing), vector in zip(pending_chunks, vectors):
            source_key = str(item["source_key"])
            chunk_index = int(item["chunk_index"])
            title = str(item["title"])
            section = str(item["section"])
            content = str(item["content"])

            if existing is None:
                db.add(
                    KnowledgeChunk(
                        source_key=source_key,
                        chunk_index=chunk_index,
                        title=title,
                        section=section,
                        content=content,
                        embedding=vector,
                    )
                )
            else:
                existing.title = title
                existing.section = section
                existing.content = content
                existing.embedding = vector

    if pending_chunks or stale_keys:
        db.commit()

    return len(pending_chunks)


def _keyword_matches(chunk: KnowledgeChunk, query_terms: list[str]) -> int:
    if not query_terms:
        return 0
    haystack = f"{chunk.title} {chunk.section} {chunk.source_key} {chunk.content}".lower()
    return sum(1 for term in query_terms if term in haystack)


def retrieve_relevant_chunks(
    db: Session,
    query_text: str,
    *,
    top_k: int = 4,
    section_filter: str | None = None,
) -> list[KnowledgeChunk]:
    """Retrieve top-K relevant knowledge chunks using pgvector cosine distance + cutoff + keyword boost."""
    cleaned_query = (query_text or "").strip()
    if not cleaned_query or top_k <= 0:
        return []

    query_vector = gemini_service.embed_text(
        cleaned_query,
        task_type="RETRIEVAL_QUERY",
    )
    distance_expr = KnowledgeChunk.embedding.cosine_distance(query_vector).label("dist")

    def _run_scored_query(sec: str | None, limit_n: int) -> list[tuple[KnowledgeChunk, float]]:
        stmt = select(KnowledgeChunk, distance_expr)
        if sec and sec != "overview":
            stmt = stmt.where(KnowledgeChunk.section == sec)
        stmt = stmt.order_by(distance_expr).limit(limit_n)
        return [(row, float(dist)) for row, dist in db.execute(stmt).all()]

    scored = _run_scored_query(section_filter, max(top_k * 2, 8))
    filtered = [(row, dist) for row, dist in scored if dist <= MAX_COSINE_DISTANCE]

    if len(filtered) < top_k and section_filter and section_filter != "overview":
        seen_ids = {row.id for row, _ in filtered}
        for row, dist in _run_scored_query(None, max(top_k * 3, 12)):
            if row.id not in seen_ids and dist <= MAX_COSINE_DISTANCE:
                filtered.append((row, dist))
                seen_ids.add(row.id)
            if len(filtered) >= top_k:
                break

    if not filtered and scored:
        # Keep only the single best-matching chunk if even top match is slightly distant
        best_row, best_dist = scored[0]
        if best_dist <= 0.90:
            filtered = [(best_row, best_dist)]

    query_terms = list(dict.fromkeys(_TOKEN_RE.findall(cleaned_query.lower())))
    if query_terms and len(filtered) > 1:
        # Boost chunks matching exact terms/identifiers while preserving distance ordering ties
        filtered.sort(
            key=lambda pair: (
                round(pair[1] - min(0.18, 0.04 * _keyword_matches(pair[0], query_terms)), 4),
                pair[1],
            )
        )

    return [row for row, _ in filtered[:top_k]]


def format_retrieved_context(chunks: list[KnowledgeChunk]) -> str:
    """Format retrieved chunks into a compact grounding block for prompts."""
    if not chunks:
        return ""
    lines = ["Relevant Profile Knowledge Chunks:"]
    for idx, chunk in enumerate(chunks, start=1):
        lines.append(f"[{idx}] ({chunk.section} - {chunk.title}): {chunk.content}")
    return "\n".join(lines)
