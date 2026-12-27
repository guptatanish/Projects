# Personal Profile & Knowledge RAG Chatbot — Backend Architecture (`ai-chat-bot`)

## 1. Executive Overview

The `ai-chat-bot` backend is a production-hardened FastAPI and PostgreSQL (`pgvector`) service built to power Tanish Gupta's personal portfolio and knowledge assistant. Designed to run cleanly on a zero-cost infrastructure stack (Render Free web service + Neon Free serverless PostgreSQL, paired with a standalone React + TypeScript + Vite + Tailwind CSS frontend on Vercel Hobby), it combines a lean 5-stage multi-agent RAG pipeline, structured UI render directives, and industry-standard security controls within a single-worker (`--workers 1`) memory footprint.

## 2. Core Technology Stack

* **Web Framework & Runtime:** Python 3.11+, FastAPI, Uvicorn (`--workers 1`), Pydantic v2, `pydantic-settings`
* **Database & Vector Search:** PostgreSQL 16, `pgvector` (768-dimensional L2-normalized embeddings), SQLAlchemy 2.0, `psycopg` v3, Alembic migrations
* **AI & Embeddings:** Google GenAI SDK (`google-genai`), Gemini Flash synthesis (`gemini-3.8-flash` primary with automatic fallback to `gemini-3.5-flash-lite` on `503`/`429`), `gemini-embedding-001` (`RETRIEVAL_DOCUMENT` / `RETRIEVAL_QUERY`)
* **Security & Quality:** PBKDF2-HMAC-SHA256 password hashing (210,000 iterations), HS256 JWT in `HttpOnly` cookies with server-side `token_version` revocation, `pytest` + `TestClient` readiness suite

## 3. 5-Stage Lean Multi-Agent RAG Pipeline

Implemented across `app/services/agent_pipeline.py`, `cache_service.py`, `knowledge_service.py`, `gemini_service.py`, and `ui_directive_agent.py`:

### Stage 1: Deterministic Intent & Scope Router

* `route_message()` classifies incoming prompts into `greeting`, `projects`, `skills_stack`, `education`, or `profile_overview` with zero extra LLM calls to conserve free-tier quota and latency.
* Uses whole-word regex boundary matching (`_has_word()`) and respects explicit frontend `scope` (`projects`, `skills`, `education`, `overview`) and `detail_level` (`concise` -> `top_k=4`, `detailed` -> `top_k=6`) parameters.
* Skips vector retrieval entirely on simple greetings.

### Stage 2: Bounded TTL Response Cache

* `BoundedTTLCache` (`app/services/cache_service.py`, thread-safe with `max_entries=128` and 300-second TTL) caches Turn-1 (no prior history) responses keyed by normalized prompt, `scope`, and `detail_level`.
* Repeat starter-prompt clicks return immediately with `cached: true` (including both text and `ui_render_directive`) without spending Gemini quota.

### Stage 3: `pgvector` Semantic Retrieval & Hybrid Keyword Boost

* Markdown source documents in `backend/knowledge/**/*.md` are split by `chunking_service.py` on `##` and `###` headings (with paragraph sub-splitting) and synced idempotently into `knowledge_chunks` via `seed_profile_knowledge()` in 50-item embedding batches.
* Queries are embedded with `task_type="RETRIEVAL_QUERY"` and L2-normalized at 768 dimensions so PostgreSQL cosine distance (`<=>`) stays accurate.
* `retrieve_relevant_chunks()` enforces a cosine distance cutoff (`MAX_COSINE_DISTANCE = 0.78`) to filter noisy off-topic chunks, applies section filtering with global top-up, and adds a lightweight keyword boost for exact technical identifiers (such as `CVF`, `<iam-chatbot>`, or `TBI-GEU`).

### Stage 4: Grounded Synthesis with Automatic Fallback & Guardrails

* `GeminiService` reuses a cached `google.genai.Client` per `(api_key, timeout_ms)`, enforces `max_output_tokens`, and wraps retrieved chunks inside `<retrieved_context>` tags with explicit prompt-injection and off-topic security rules.
* `_generate_with_fallback()` automatically retries on a distinct fallback Gemini model if the primary model returns `503` (`AI_UNAVAILABLE`) or `429` (`RateLimitExceededError`).

### Stage 5: Structured UI Render Directive Agent (`ui_render_directive`)

* `generate_ui_render_directive()` inspects the final reply using Gemini Structured Outputs (`response_mime_type="application/json"` with a flat Pydantic `UiRenderDirective` schema) to emit up to 2 structured UI blocks from 5 allowed types: `accordion`, `card`, `data_table`, `progress_bar`, and `stepper`.
* Skipped on greetings and short replies, cached with Turn-1 responses, persisted in `messages.response_metadata` for reload hydration, and fails silently to `null` on timeout or quota errors so chat replies never break.

## 4. Database Schema, Persistence & Neon Serverless Tuning

* **Tables (`app/models/`):**
  * `users`: `id`, unique indexed `email`, `full_name`, `password_hash`, `token_version` (default `1`), timestamps.
  * `conversations`: `id`, nullable `user_id` (`ON DELETE SET NULL`), `title`, timestamps.
  * `messages`: `id`, `conversation_id` (`ON DELETE CASCADE`), `role`, `content`, `model`, `response_metadata` (JSON storing `mode`, `sources`, `hero_type`, `hero_data`, `cached`, `ui_render_directive`, `finish_reason`), `created_at`.
  * `knowledge_chunks`: `id`, unique `(source_key, chunk_index)`, `title`, indexed `section`, `content`, `embedding` (`VECTOR(768)`), timestamps.
* **Two-Phase Commit Hygiene:** `chat_service.py` commits the user message and loads bounded history (`HISTORY_MESSAGE_LIMIT=20`, `HISTORY_MAX_CHARS=16000`) *before* calling external Gemini APIs, then persists the assistant reply in a second short transaction—preventing open transactions from exhausting connections during slow LLM calls.
* **Neon Serverless Pooling:** `app/db/session.py` configures `pool_pre_ping=True`, `pool_recycle=240`, `pool_size=5`, and `max_overflow=5` to handle Neon's 5-minute idle auto-suspend cleanly.
* **Alembic Safety:** `alembic/env.py` escapes `%` characters in database URLs so special characters in cloud credentials never break `ConfigParser`.

## 5. Authentication, Security & Reliability Hardening

* **Revocable HttpOnly Cookie Auth:** `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, and `/api/auth/me` issue HS256 JWTs in `HttpOnly` cookies (`SameSite=Lax`, `Secure=True` in production for same-origin `/api/*` proxying) with `Cache-Control: no-store`. Logging out increments `users.token_version` server-side so replayed cookies immediately fail with `401`.
* **Anti-Enumeration & IDOR Protection:** Unknown-email logins execute a constant-time dummy PBKDF2 verification and return the exact same `401 INVALID_CREDENTIALS` message as wrong passwords. All conversation endpoints enforce `ensure_conversation_owner()` (`403 FORBIDDEN` on cross-user access).
* **CSRF, Headers & Production Lock:** Mutating requests (`POST`, `PATCH`, `DELETE`) validate the `Origin` header against configured `CORS_ORIGINS` (`403 CSRF_ORIGIN_REJECTED`). Middleware attaches `X-Request-ID`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Strict-Transport-Security` (in production). Swagger/OpenAPI routes (`/docs`, `/redoc`, `/openapi.json`) are disabled (`404`) when `ENVIRONMENT=production`, and production boot fails fast if `JWT_SECRET_KEY` is weak or `COOKIE_SECURE` is false.
* **Rate Limiting & Disconnect Safety:** Thread-safe sliding-window minute + UTC daily limiters protect both chat (`user:{id}`) and auth (`IP`) endpoints with periodic stale-key pruning and numeric `Retry-After` headers on `429`. `POST /api/chat` runs blocking pipeline work via `run_in_threadpool` and checks `request.is_disconnected()` before persisting.

## 6. API Surface & Standardized Error Contract

* **Health:** `GET /` and `GET /api/health` (runs `SELECT 1` to report `status: "ok" | "degraded"` and `database: "reachable" | "unreachable"`).
* **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`.
* **Conversations:** `GET /api/conversations`, `POST /api/conversations`, `GET /api/conversations/{id}`, `PATCH /api/conversations/{id}` (non-empty title rename), `DELETE /api/conversations/{id}`.
* **Chat:** `POST /api/chat` (text-only JSON accepting `message`, optional `conversation_id`, `scope`, `detail_level`).
* **Error Envelope:** All exceptions (`AppError`, validation, HTTP, and unhandled `500`s) return `{ "error": { "code": "...", "message": "..." } }` with `X-Request-ID` headers.

## 7. Deployment Architecture & Testing

* **Deployment Parity:** Configured via `backend/render.yaml` and `backend/Procfile` (`alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 1`, `healthCheckPath: /api/health`), with FastAPI `lifespan` disposing DB pools cleanly on shutdown.
* **Automated Verification:** `backend/tests/test_production_readiness.py` (`pytest`) validates production secret/cookie/docs guards, full auth + logout revocation + CSRF + security headers + cross-user `403` isolation, and `429` `Retry-After` headers.