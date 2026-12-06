# Major Engineering Projects - Tanish Gupta

## 1. MultiZone Computer Vision Framework (libs/cvf)
- **Role & Scope:** Enterprise visual pipeline builder, bidirectional schema adapter engine, spatial preprocessing suite, and real-time/historical execution viewer inside an Nx monorepo.
- **Tech Stack:** React 18, TypeScript, Nx, Vite, Tailwind CSS, React Flow (`@xyflow/react`), Konva (`react-konva`), WebGL 1.0 (GLSL), Zustand, TanStack Query & Table, Zod, OIDC, SSE (`EventSource`, `@microsoft/fetch-event-source`), AWS S3, Vitest, SonarQube, Jenkins.
- **Key Highlights:** Up to 15 spatial zones x 5 CV capabilities; canonical `crop -> resize -> rotate -> flip -> fisheye` serialization; flat video playback with 4-stage LIFO inverse `mapCoordinate()` SVG overlays; 3000ms HTML5 codec deadlock guard; hybrid SSE + historical gap backfilling with O(1) trim-relative frame indexing; SonarQube Cognitive Complexity refactored from 36 to <= 15.

## 2. Enterprise IAM AI Assistant UI (<iam-chatbot>)
- **Role & Scope:** Embeddable Shadow DOM Web Component supporting Compact Widget and Full Web-App (`?mode=webapp`) modes for enterprise identity and access management workflows.
- **Tech Stack:** Angular, TypeScript, RxJS, Shadow DOM Web Elements, ECharts, FastAPI BFF, OAuth2/OIDC, OpenShift, Karma/Jasmine.
- **Multi-Agent Backend (LangGraph & AWS Bedrock):** Orchestrator, Advisor, and Action agents across 200+ S3/Confluence KB docs and 4 apps (>95% accuracy, ~30% faster via Redis caching, ~60% fewer Action Agent input tokens via dynamic prompt/tool loading, AWS Lambda S3 sidecar ingestion, RBAC + priority filtering, 90% SonarQube benchmark).
- **Key Highlights:** Resolved production blank ECharts rendering inside single-bundle Web Elements; engineered 3-layer protection against async ghost replies across chat switches; built metadata-driven progressive forms calling `/api/lookup` with in-RAM caching for 5,000-10,000+ records; synchronized multi-tab sessions with cross-user cache isolation.

## 3. Enterprise Ready Design Base (enterprise-ui)
- **Role & Scope:** Personal enterprise-grade React 19 + TypeScript component library and design system packaged in Vite Library Mode.
- **Tech Stack:** React 19, TypeScript, Vite 5 (Library Mode + `vite-plugin-dts`), Tailwind CSS v4, `class-variance-authority`, `clsx`, `tailwind-merge`, `@fontsource/inter`, Storybook 8, ESLint 9 flat config, Prettier, Vitest + React Testing Library.
- **Key Highlights:** 34 core UI components + 6 building blocks (40 modules total) with only 4 lightweight runtime dependencies (18.00 kB gzipped ESM); JIT-safe inline color overrides; explicit inline CSS Grid for `DateTimePicker` (HH:MM:SS + clickable Month/Year grids); `MutationObserver` `.dark` ancestor contrast detection in `ProgressBar` and `RadioGroup`; zero-error React 19 strict TypeScript compilation.

## 4. Personal Profile & Knowledge RAG Chatbot (ai-chat-bot)
- **Role & Scope:** Full-stack text-only portfolio RAG assistant deployed on Vercel Hobby, Render Free, and Neon Free PostgreSQL.
- **Tech Stack:** React, TypeScript, Vite, Tailwind CSS, `enterprise-ui`, Python, FastAPI, SQLAlchemy, Alembic, PostgreSQL (`pgvector`), Google GenAI SDK (`gemini-embedding-001`, Gemini Flash).
- **Key Highlights:** HttpOnly JWT cookie authentication with strict conversation ownership checks, per-user/IP rate limiting, two-phase DB transaction hygiene, 768-dim L2-normalized `pgvector` retrieval over sanitized Markdown knowledge docs, TTL response caching, and a lean multi-agent pipeline with dynamic `enterprise-ui` render directives.

## 5. Real-Time 1v1 Video Application Prototype (Roast Battle)
- **Role & Scope:** Full-stack real-time 1v1 live video matchmaking, audience tug-of-war voting, and admin moderation prototype (focused on frontend architecture and real-time integration).
- **Tech Stack:** Next.js, TypeScript, Zustand, WebRTC, Socket.IO, FastAPI, Redis, JWT authentication.
- **Key Highlights:** Coordinated live WebRTC signaling, real-time Socket.IO room/voting state updates, and modular Zustand state stores across live viewer and moderation screens.
