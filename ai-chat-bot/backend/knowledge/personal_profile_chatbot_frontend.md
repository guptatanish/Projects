# AI Chat Bot — Frontend Documentation

`ai-chat-bot/frontend` is a standalone React 19, TypeScript, Vite, and Tailwind CSS v4 single-page application that connects to the FastAPI + PostgreSQL (`pgvector`) multi-agent RAG backend.

---

## 1. Architecture & Phase 10 Scope

### Key Architectural Decisions

* **Standalone Native-Tailwind UI:** Built as a self-contained React 19, TypeScript, Vite, and Tailwind CSS v4 application so `ai-chat-bot/frontend` builds and deploys independently on Vercel Hobby with zero external monorepo build dependencies.
* **Generative UI Directives (`UiDirectiveRenderer`):** Backend-emitted `ui_render_directive` blocks (`accordion`, `card`, `data_table`, `progress_bar`, `stepper`) are rendered in native Tailwind CSS, capped at 2 blocks per reply, guarded against null/malformed fields, and wrapped in React `ErrorBoundary` isolation.
* **Same-Origin Cookie Networking:** All API requests default to relative `/api` with `credentials: 'include'`. Local development proxies `/api` via `vite.config.ts` to `http://127.0.0.1:8000`; production rewrites `/api/:path*` to Render via `vercel.json`.
* **Security & Hardening (Option A):**
  * `HttpOnly` cookie session auth (`ai_chat_bot_session`) with `cache: 'no-store'` on `/api/auth/*` calls and zero `localStorage` token storage.
  * Server-synchronized `429` rate-limit cooldowns using the `Retry-After` header (60s fallback), keeping `Send` locked even if the alert banner is dismissed.
  * `X-Request-ID` header capture on API errors for production log tracing.
  * Safe Markdown rendering with strict URL sanitization (`https:`, `http:`, `mailto:` only; `javascript:` and `data:` blocked) and no `dangerouslySetInnerHTML`.
* **Dropped Features:** Pinned conversations (`is_pinned`) and message ratings (`Helpful` / `Needs work`) were removed from both backend and frontend contracts.

---

## 2. Tech Stack

| Layer | Technology |
| :--- | :--- |
| Framework | React 19 (`react`, `react-dom`) |
| Language | TypeScript |
| Build Tool | Vite (`@vitejs/plugin-react`) |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`, `@fontsource/inter`) |
| Linting | `oxlint` (scoped to `src`) |
| Hosting | Vercel Hobby (same-origin `/api` rewrite to Render Free) |

---

## 3. Project Structure

```text
ai-chat-bot/frontend/
├── .env.example
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── vercel.json
├── vite.config.ts
└── src/
    ├── App.tsx
    ├── index.css
    ├── main.tsx
    ├── types/
    │   └── chat.ts
    ├── services/
    │   ├── api.ts
    │   ├── auth.service.ts
    │   ├── chat.service.ts
    │   └── conversation.service.ts
    ├── utils/
    │   └── markdown.tsx
    └── components/
        ├── AuthView.tsx
        ├── ChatAlertBanner.tsx
        ├── ChatEmptyState.tsx
        ├── ChatHeader.tsx
        ├── ChatPage.tsx
        ├── ConversationSidebar.tsx
        ├── ErrorBoundary.tsx
        ├── MessageBubble.tsx
        ├── MessageInput.tsx
        ├── MessageList.tsx
        ├── Toast.tsx
        ├── TypingIndicator.tsx
        └── UiDirectiveRenderer.tsx
```

---

## 4. Module-by-Module Breakdown

### Types & Shared Utilities

* **`src/types/chat.ts`**: Locked TypeScript contracts matching the frozen Phase 10 FastAPI backend:
  * Auth: `AuthUser`, `AuthSessionResponse`, `LoginPayload`, `RegisterPayload`, `LogoutResponse`.
  * Chat: `ProfileScopeFilter` (`all | projects | skills | education | overview`), `ChatDetailLevel` (`concise | detailed`), `ChatRequestPayload`, `ChatResponsePayload`, `SourceCitation`, `UiRenderDirective`, `UiDirectiveBlock`.
  * Conversations: `ConversationSummary`, `ConversationDetail`, `PersistedMessageItem`, `MessageResponseMetadata`.
  * Errors & Health: `KnownApiErrorCode` (including `CSRF_ORIGIN_REJECTED`, `AI_RATE_LIMITED`), `ApiErrorResponse`, `HealthCheckResponse`.
* **`src/utils/markdown.tsx`**: Shared pure-React Markdown renderer (`renderInlineMarkdown`, `MarkdownContent`) supporting headings (`#`–`####`), bold, italics, inline code, fenced code blocks with language headers, tables, blockquotes, horizontal rules, nested lists, and sanitized external links.

### Services Layer

* **`src/services/api.ts`**: Centralized `apiRequest<T>()` transport using `VITE_API_BASE_URL` (default `/api`), `credentials: 'include'`, optional `cache: 'no-store'`, `Retry-After` parsing, `X-Request-ID` extraction, and unified `ChatApiError` mapping.
* **`src/services/auth.service.ts`**: `getCurrentUser()`, `loginUser()`, `registerUser()`, and `logoutUser()` with `noStore: true`. Treats `401` on `/api/auth/me` as an unauthenticated state (`null`) rather than a fatal crash.
* **`src/services/chat.service.ts`**:
  * `checkBackendHealth()` and `isBackendHealthy()` (healthy only when `status === 'ok' && database === 'reachable'`).
  * `sendChatMessage()` sending clean `{ message, conversation_id, scope, detail_level }` JSON without prompt-prefix mutation.
* **`src/services/conversation.service.ts`**: `listConversations()`, `createConversation()`, `getConversationDetail()`, `renameConversation()` (`PATCH`), `deleteConversation()` (`DELETE`), and `mapPersistedMessageToItem()` hydrating `response_metadata` (`mode`, `sources`, `cached`, `ui_render_directive`) on reload.

### UI Components

* **`src/App.tsx`**: Wraps `<ChatPage />` in `<ErrorBoundary>` and fires a silent `GET /api/health` warm-up ping on mount to wake Render + Neon.
* **`src/components/ErrorBoundary.tsx`**: Reusable React Error Boundary supporting full-page fallback and compact inline fallback for `UiDirectiveRenderer`.
* **`src/components/AuthView.tsx`**: Session-check loader (`>5s` Render cold-start notice) and Login/Register form with `autoComplete`, `full_name` (1–120 chars), `password` (8–128 chars), show/hide toggle, password clearing on submit/switch/unmount, portfolio topic pills, and live backend status pill.
* **`src/components/ChatPage.tsx`**: Modular workspace orchestrator managing auth boot, `AbortController` + monotonic sequence guard on rapid thread switching, `Stop` cancellation + thread re-sync, duplicate-free `Retry`, and 1-second `429` cooldown countdowns.
* **`src/components/ChatHeader.tsx`**: Top bar with mobile menu / desktop sidebar toggles, active thread title, health badge (`online`, `degraded (DB)`, `offline`, `checking`), user display name, and `New Thread` / `Health` / `Logout` actions.
* **`src/components/ChatAlertBanner.tsx`**: Error and `429` rate-limit banner displaying friendly titles, live cooldown countdown (`Ready in Xs`), `X-Request-ID` reference, `Retry`, and `Dismiss`.
* **`src/components/ChatEmptyState.tsx`**: Welcome screen (`ChatEmptyState`) with grounding disclaimer and thread-switching skeleton loader (`ChatLoadingSkeleton`).
* **`src/components/ConversationSidebar.tsx`**: Searchable thread list, semantic `<button>` thread selectors (no nested interactive elements), race-guarded inline rename (`Enter` / `onBlur`), Escape/focus-managed delete confirmation dialog, and responsive mobile drawer.
* **`src/components/MessageInput.tsx`**: Auto-growing textarea composer with `scope` button group, `Response Options` popover (`detail_level` + non-resetting `Focus Scope` draft), starter prompt chips (`{ label, scope }`), Markdown preview (`Preview MD` / `Edit`), and `Send` / `Stop` controls.
* **`src/components/MessageList.tsx`**: Accessible `role="log"` message feed that auto-scrolls only when new messages are appended or generation begins.
* **`src/components/MessageBubble.tsx`**: User and assistant bubbles with `Multi-Agent RAG` / `pgvector RAG`, `Cached`, and active model badges, safe `MarkdownContent`, `<UiDirectiveRenderer />`, `Sources` citation chips (`title` + `section`), and clipboard `Copy`.
* **`src/components/UiDirectiveRenderer.tsx`**: Renders up to 2 backend directive blocks (`accordion`, `card`, `data_table`, `progress_bar`, `stepper`) in native Tailwind with defensive `?? []` guards, clamped percentages (`0–100`), unknown-component fallback (`null`), and per-block `ErrorBoundary` isolation.
* **`src/components/TypingIndicator.tsx`**: Spinner + skeleton loading bubble with a `>5s` Render cold-start hint.
* **`src/components/Toast.tsx`**: Tone-styled transient notifications (`success`, `warning`, `error`, `info`).

---

## 5. Development Evolution (Phases 1 → 10)

| Phase | Milestone Summary |
| :--- | :--- |
| **Phase 1 — Basic Loop** | Established `types/chat.ts`, `chat.service.ts`, `MessageInput`, `MessageList`, and `ChatPage` against stateless `POST /api/chat` and `GET /api/health`. |
| **Phase 2 — Gemini Flash & Markdown** | Added `KnownApiErrorCode`, retryable vs. `429` error handling, `TypingIndicator`, auto-growing composer, starter chips, `AbortController` stop, and pure-React Markdown rendering. |
| **Phase 3 — PostgreSQL Persistence** | Added `conversation.service.ts`, `ConversationSidebar`, `204` delete handling, and `mapPersistedMessageToItem()` for multi-turn persisted threads. |
| **Phase 4 — Attachments & Rate Limits** | Added client-side image validation (JPEG/PNG/WebP), preview pills, and `413`/`422`/`429` banner handling. |
| **Phase 5 — Cookie Auth & Polish** | Wired `/api/auth/*` (`HttpOnly` cookie, `credentials: 'include'`), `401`/`403` handling, `PATCH` rename, `ImagePreview`, single-hero cards, ratings, pins, and toasts. |
| **Phase 6 — Text-Only Migration** | Retired image uploads, `ImagePreview.tsx`, and `FormData` paths to focus on clean text-only JSON chat. |
| **Phase 7 — pgvector RAG** | Typed `pgvector_rag` mode and added emerald RAG grounding badges in `MessageBubble.tsx`. |
| **Phase 8 — Multi-Agent RAG** | Added `multi_agent_rag` mode and fallback model badge reporting. |
| **Phase 10 — Hardening & Standalone Prep (Stages 10.7–10.9)** | Finalized standalone native-Tailwind UI architecture and removed legacy prompt-prefix mutation; split `ChatPage.tsx` into modular components; added `UiDirectiveRenderer`, `ErrorBoundary`, `AuthView`, `Retry-After` timers, `X-Request-ID` tracing, `AbortController` thread-switch guards, Vite `/api` proxy, `.env.example`, and `vercel.json`. |

---

## 6. Local Development & Verification

### Commands (from `ai-chat-bot/frontend`)

```powershell
npm install
npx oxlint --quiet src
npm run build
npm run dev
```

*(Recommended `package.json` lint script: `"lint": "oxlint --quiet src"` so `node_modules/` is never scanned.)*

### Environment & Proxy Configuration

* **`.env.example`**:

  ```env
  VITE_API_BASE_URL=
  ```
* **`vite.config.ts`**: Proxies `/api` to `http://127.0.0.1:8000` with `changeOrigin: true` and `resolve.dedupe: ['react', 'react-dom']`.
* **`vercel.json`**:
  * Rewrites `/api/:path*` to `https://<YOUR_RENDER_SERVICE>.onrender.com/api/:path*`.
  * SPA fallback `/(.*)` → `/index.html`.
  * Security headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and baseline `Content-Security-Policy`.

---

## 7. Pre-Deployment Checklist (Stage 10.10)

1. Replace `YOUR_RENDER_SERVICE.onrender.com` in `frontend/vercel.json` with the live Render backend URL.
2. Deploy `ai-chat-bot/frontend` on Vercel Hobby with Root Directory `ai-chat-bot/frontend`, Build Command `npm run build`, and `VITE_API_BASE_URL=""`.
3. Add the live `https://<app>.vercel.app` URL to `CORS_ORIGINS` on Render and restart the backend.
4. Run the live smoke test:
   * Cold-start `>5s` hint on first load, `GET /api/health` (`ok` + `reachable`), and `/docs` returning `404`.
   * Register, Login, hard-refresh persistence, Logout + replayed cookie returning `401`, cross-user thread isolation (`403`), and bad `Origin` rejection (`403`).
   * Grounded RAG replies with citation chips, Turn-1 `Cached` badge, all 5 `UiDirectiveRenderer` blocks surviving hard refresh, `429` `Retry-After` countdown, and `Stop`/`Retry` history stability.