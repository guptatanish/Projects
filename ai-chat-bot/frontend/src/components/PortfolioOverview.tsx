// Public Portfolio Overview Landing Page (/) — Verified against live RAG knowledge base

import { useState } from 'react';
import type { ProfileScopeFilter } from '../types/chat';
import type { AppView } from './TopNavBar';

interface PortfolioOverviewProps {
  onNavigate: (view: AppView) => void;
  onAskAssistant: (prompt: string, scope?: ProfileScopeFilter) => void;
}

interface MetricTile {
  value: string;
  label: string;
  detail: string;
}

interface FeaturedProject {
  id: string;
  title: string;
  category: string;
  badge?: string;
  summary: string;
  highlights: string[];
  techTags: string[];
  askPrompt: string;
  askScope: ProfileScopeFilter;
  secondaryAction?: {
    label: string;
    view: AppView;
  };
}

interface StarterQuestion {
  prompt: string;
  scope: ProfileScopeFilter;
}

interface TechCategory {
  title: string;
  subtitle: string;
  skills: string[];
}

interface EducationEntry {
  level: string;
  institution: string;
  score: string;
  notes?: string;
}

const IMPACT_METRICS: MetricTile[] = [
  {
    value: '>95%',
    label: 'AI Response Accuracy',
    detail: 'Enterprise IAM multi-agent RAG across 200+ KB docs & 4 apps (above 80% KPI target)',
  },
  {
    value: '~60%',
    label: 'Token Reduction',
    detail: 'Dynamic role- & app-scoped prompt/tool loading in the IAM Action Agent',
  },
  {
    value: '40 in 18 kB',
    label: 'enterprise-ui Modules',
    detail: 'React 19 + TS design system, gzipped ESM with only 4 runtime dependencies',
  },
  {
    value: '36 → ≤15',
    label: 'SonarQube Complexity',
    detail: 'Refactored CVF schema parsers + 90% SonarQube quality benchmark on IAM',
  },
  {
    value: '8.48 / 10',
    label: 'B.Tech SGPA',
    detail: 'Graphic Era Deemed to be University (8 semesters) + TBI-GEU Inventorium exposure',
  },
];

const ASSISTANT_CAPABILITIES = [
  {
    title: 'Grounded & Honest',
    description:
      'Every answer is strictly grounded in verified portfolio knowledge with source citations—never fabricated experience or out-of-scope claims.',
  },
  {
    title: 'Dynamic Generative UI',
    description:
      'Replies automatically pair Markdown explanations with interactive Cards, Data Tables, Progress Bars, Steppers, and Accordions.',
  },
  {
    title: 'Scoped Controls',
    description:
      'Filter questions by All, Projects, Skills, Education, or Overview and toggle concise vs. detailed responses.',
  },
];

const LANDING_STARTER_PROMPTS: StarterQuestion[] = [
  {
    prompt: "Compare all 4 of Tanish's major projects side by side with tech stack and top metrics.",
    scope: 'projects',
  },
  {
    prompt: 'Walk through the MultiZone CVF spatial pipeline and inverse SVG projection.',
    scope: 'projects',
  },
  {
    prompt: "Explain Tanish's Angular <iam-chatbot> frontend and LangGraph multi-agent backend.",
    scope: 'projects',
  },
  {
    prompt: 'How is enterprise-ui bundled down to 18 kB gzipped with 40 modules?',
    scope: 'projects',
  },
  {
    prompt: 'How does this ai-chat-bot RAG pipeline and security architecture work?',
    scope: 'projects',
  },
  {
    prompt: 'What does Tanish evaluate in React & TypeScript technical interviews?',
    scope: 'overview',
  },
];

const FEATURED_PROJECTS: FeaturedProject[] = [
  {
    id: 'cvf',
    title: 'MultiZone Computer Vision Framework (CVF)',
    category: 'Enterprise Visual Pipeline Builder & Real-Time Execution Viewer (Nx Monorepo)',
    badge: 'Spatial CV + WebGL',
    summary:
      'Interactive node-graph and vector-canvas platform scaling up to 15 spatial zones × 5 CV capabilities with real-time telemetry and historical S3 playback.',
    highlights: [
      'Solved non-commutative 2D spatial transformation drift via a canonical serialization pipeline (crop → resize → rotate → flip → fisheye) and real-time WebGL 1.0 (GLSL) fisheye unwrapping.',
      'Built flat video playback with a 4-stage LIFO inverse mapCoordinate() SVG overlay projection engine to eliminate double-rotated or misaligned bounding boxes.',
      'Implemented a 3000ms HTML5 codec deadlock guard (video.onerror + race timeout) plus hybrid Server-Sent Events (SSE) and AWS S3 historical gap backfilling with O(1) trim-relative frame indexing.',
      'Refactored deeply nested schema parsers into flat handler maps, dropping SonarQube Cognitive Complexity from 36 down to ≤ 15, and resolved 22 Vitest code smells.',
    ],
    techTags: [
      'React 18',
      'TypeScript',
      'Nx',
      'Vite',
      'Tailwind CSS',
      'React Flow',
      'Konva',
      'WebGL 1.0',
      'Zustand',
      'TanStack Query & Table',
      'Zod',
      'OIDC',
      'SSE',
      'AWS S3',
      'Vitest',
      'SonarQube',
      'Jenkins',
    ],
    askPrompt:
      'Walk through the MultiZone CVF spatial pipeline, WebGL fisheye unwrapping, inverse SVG projection, and SonarQube refactoring.',
    askScope: 'projects',
  },
  {
    id: 'iam',
    title: 'Enterprise IAM AI Assistant (<iam-chatbot> + LangGraph)',
    category: 'Embeddable Shadow DOM Micro-Frontend & Multi-Agent AI Backend',
    badge: '>95% Accuracy • ~60% Fewer Tokens',
    summary:
      'Framework-agnostic Angular 18 Custom Web Element paired with a Python LangGraph multi-agent backend serving 200+ Knowledge Base documents across 4 enterprise applications.',
    highlights: [
      'Packaged an Angular 18 conversational interface as a Custom Web Element (@angular/elements) with ViewEncapsulation.ShadowDom isolation supporting both Compact Widget and Full Web-App (?mode=webapp) modes.',
      'Resolved blank ECharts rendering inside single-bundle Web Elements via eager provideEchartsCore({ echarts }), built a 3-layer async ghost-reply guard (AbortController, silent AbortError handling, chatSessionMark stamps), and engineered metadata-driven progressive forms backed by /api/lookup with in-RAM caching (5,000–10,000+ records), virtual scrolling, OAuth2/JWT RBAC, and multi-tab session isolation.',
      'Built the Advisor Agent from scratch and enhanced the Orchestrator and Action agents in LangGraph + Python—achieving >95% response accuracy, ~60% Action Agent input token reduction via dynamic role/app-scoped prompt & tool loading, RBAC + High/Medium priority filtering, config-driven onboarding, and a 90% SonarQube benchmark.',
    ],
    techTags: [
      'Angular 18',
      'TypeScript',
      'RxJS',
      'Shadow DOM Web Elements',
      'ECharts',
      'Python',
      'FastAPI BFF',
      'LangGraph',
      'OAuth2/OIDC',
      'RBAC',
      'OpenShift',
      'Karma/Jasmine',
    ],
    askPrompt:
      "Explain Tanish's Angular <iam-chatbot> frontend architecture and LangGraph multi-agent backend metrics.",
    askScope: 'projects',
  },
  {
    id: 'enterprise-ui',
    title: 'Enterprise Ready Design Base (enterprise-ui)',
    category: 'Self-Contained React 19 Component Library & Design System',
    badge: '40 Modules • 18.00 kB Gzipped',
    summary:
      'Zero-wrapper React 19 + TypeScript component library with 34 UI components, 6 foundational building blocks, WAI-ARIA keyboard accessibility, and interactive Storybook 8 documentation.',
    highlights: [
      'Authored 34 core UI components and 6 foundational building blocks (40 modules total) natively in React 19 + TypeScript with WAI-ARIA accessibility, keyboard navigation, and inline SVGs.',
      'Bundled in Vite Library Mode (vite-plugin-dts) emitting tree-shakeable ESM (18.00 kB gzipped), CJS, CSS tokens, and strict .d.ts declarations with only 4 lightweight runtime dependencies.',
      'Solved Tailwind CSS v4 build-time JIT purging for runtime hex themes via inline style routing (isCssColorValue), built a MutationObserver-backed .dark ancestor contrast handler (ProgressBar, RadioGroup), and engineered an explicit CSS Grid DateTimePicker (HH:MM:SS + clickable Month/Year grids).',
      'Documented all modules in Storybook 8 with ESLint 9 flat config, Prettier, and Vitest + React Testing Library.',
    ],
    techTags: [
      'React 19',
      'TypeScript',
      'Vite Library Mode',
      'Tailwind CSS v4',
      'Storybook 8',
      'CVA',
      'ESLint 9',
      'Prettier',
      'Vitest',
      'React Testing Library',
    ],
    askPrompt:
      'How is enterprise-ui architected and bundled down to 18 kB gzipped with 40 modules, runtime hex themes, and dark-mode contrast handling?',
    askScope: 'projects',
    secondaryAction: {
      label: 'Explore UI Kit',
      view: 'enterprise-ui',
    },
  },
  {
    id: 'ai-chat-bot',
    title: 'Personal Profile & Knowledge RAG Chatbot (ai-chat-bot)',
    category: 'Full-Stack Multi-Agent RAG Assistant (Zero-Cost Production Architecture)',
    badge: 'This Application',
    summary:
      'Production-hardened React 19 + FastAPI + pgvector multi-agent RAG portfolio assistant running on Vercel Hobby, Render Free, and Neon Free.',
    highlights: [
      'Frontend: Standalone React 19 + TypeScript + Vite + Tailwind CSS v4 SPA featuring an ErrorBoundary-isolated UiDirectiveRenderer supporting 5 generative UI blocks (accordion, card, data_table, progress_bar, stepper), safe Markdown URL sanitization, AbortController thread-switch guards, and X-Request-ID / Retry-After error handling.',
      'Backend: Single-worker (--workers 1) Python FastAPI service on Render Free paired with Neon Free serverless PostgreSQL (pgvector), SQLAlchemy, Alembic, and Google GenAI (gemini-embedding-001 768-dim L2-normalized vectors + Gemini Flash).',
      'Security & AI Pipeline: Lean 5-stage multi-agent RAG pipeline with deterministic routing, TTL response caching, two-phase DB transaction hygiene, revocable HttpOnly JWT cookie auth (token_version), constant-time anti-enumeration login, 403 ownership guards, Origin CSRF validation, sliding-window rate limiting, and prompt-injection guardrails.',
    ],
    techTags: [
      'React 19',
      'TypeScript',
      'Vite',
      'Tailwind CSS v4',
      'Python',
      'FastAPI',
      'PostgreSQL',
      'pgvector',
      'SQLAlchemy',
      'Alembic',
      'Google GenAI SDK',
      'Vercel',
      'Render',
      'Neon',
    ],
    askPrompt:
      'Explain how this ai-chat-bot multi-agent RAG pipeline, pgvector retrieval, generative UI directives, and security architecture work.',
    askScope: 'projects',
  },
];

const TECH_STACK_GROUPS: TechCategory[] = [
  {
    title: 'Frontend & UI Architecture',
    subtitle: 'Design systems, micro-frontends & real-time visual interfaces',
    skills: [
      'React (18 & 19)',
      'TypeScript',
      'Angular 18',
      'Vite',
      'Nx Monorepo',
      'Tailwind CSS v4',
      'Zustand',
      'TanStack Query & Table',
      'React Flow',
      'Konva',
      'WebGL 1.0 (GLSL)',
      'RxJS',
      'Shadow DOM Web Elements',
      'ECharts',
      'Storybook 8',
    ],
  },
  {
    title: 'Backend, Databases & AI/RAG',
    subtitle: 'Multi-agent orchestration, vector search & API design',
    skills: [
      'Python',
      'FastAPI',
      'LangGraph',
      'Google GenAI SDK',
      'Gemini Flash',
      'gemini-embedding-001',
      'PostgreSQL',
      'pgvector',
      'SQLAlchemy',
      'Alembic',
      'REST APIs',
      'Server-Sent Events (SSE)',
      'Node.js',
    ],
  },
  {
    title: 'Quality, Testing, DevOps & Cloud',
    subtitle: 'Automated quality gates, CI/CD & zero-cost cloud deployment',
    skills: [
      'Vitest',
      'React Testing Library',
      'JSDOM',
      'Karma/Jasmine',
      'ESLint 9 (flat configs)',
      'Prettier',
      'SonarQube',
      'Jenkins CI/CD',
      'Docker',
      'Git',
      'WSL 2',
      'AWS S3',
      'Vercel',
      'Render',
      'Neon',
    ],
  },
];

const EDUCATION_TIMELINE: EducationEntry[] = [
  {
    level: 'Undergraduate Degree',
    institution: 'Graphic Era Deemed to be University, Dehradun',
    score: '8.48 / 10 SGPA (8 Semesters)',
    notes:
      'Gained early-stage product pitching and technical review exposure at TBI-GEU Inventorium (Technology Business Incubator).',
  },
  {
    level: 'Senior Secondary (Class 12th — Science-Math)',
    institution: 'Lady Anusuya Singhania Educational Academy, Jhalawar',
    score: '77.4%',
  },
  {
    level: 'Secondary (Class 10th)',
    institution: "St. Mary's Convent School",
    score: '7.6 CGPA',
  },
];

export function PortfolioOverview({
  onNavigate,
  onAskAssistant,
}: PortfolioOverviewProps) {
  const [expandedProjects, setExpandedProjects] = useState<Record<string, boolean>>({});

  const toggleProjectDetails = (id: string) => {
    setExpandedProjects((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="h-full overflow-y-auto bg-slate-950 text-slate-100 scroll-smooth">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
        {/* 1. Hero Section */}
        <section className="rounded-3xl border border-slate-800 bg-slate-900/90 p-6 sm:p-10 shadow-lg shadow-black/20">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium mb-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 border border-indigo-400/30 px-3 py-1 text-indigo-300">
              Frontend &amp; Full-Stack Software Developer
            </span>
            <span className="inline-flex items-center rounded-full bg-slate-800 border border-slate-700/80 px-3 py-1 text-slate-300">
              Bengaluru, India
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Tanish Gupta
          </h1>

          <p className="mt-4 max-w-3xl text-sm sm:text-base text-slate-300 leading-relaxed">
            Builds production-grade enterprise web applications, reusable React &amp; TypeScript
            design systems, real-time visual analytics &amp; spatial computer-vision interfaces, and
            full-stack multi-agent AI/RAG assistants. Operates across large multi-team monorepos (
            <span className="font-medium text-slate-100">
              React, TypeScript, Angular, Vite, Nx
            </span>
            ) and{' '}
            <span className="font-medium text-slate-100">
              Python FastAPI + PostgreSQL (pgvector)
            </span>{' '}
            backends with strict automated testing and static-analysis quality gates.
          </p>

          {/* Primary CTAs */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('chat')}
              className="px-5 py-2.5 rounded-xl bg-indigo-500 text-white text-sm font-medium hover:bg-indigo-400 transition-colors cursor-pointer"
            >
              Start Chatting with My AI Assistant
            </button>

            <button
              type="button"
              onClick={() => onNavigate('enterprise-ui')}
              className="px-5 py-2.5 rounded-xl border border-slate-700 bg-slate-800/80 text-slate-100 text-sm font-medium hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Explore Enterprise UI (40 Modules)
            </button>
          </div>

          {/* Quick-Jump Section Links */}
          <div className="mt-6 pt-5 border-t border-slate-800 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-400">
            <span className="text-slate-500">Jump to:</span>
            <a href="#projects" className="hover:text-white transition-colors">
              Featured Projects
            </a>
            <a href="#tech-stack" className="hover:text-white transition-colors">
              Tech Stack
            </a>
            <a href="#education" className="hover:text-white transition-colors">
              Education &amp; Incubation
            </a>
          </div>
        </section>

        {/* 2. Headline Impact Metrics Strip */}
        <section aria-label="Headline impact metrics">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {IMPACT_METRICS.map((metric) => (
              <div
                key={metric.label}
                className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 flex flex-col justify-between"
              >
                <div>
                  <p className="text-xl font-bold tracking-tight text-white">
                    {metric.value}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-indigo-300">
                    {metric.label}
                  </p>
                </div>
                <p className="mt-2 text-[11px] text-slate-400 leading-relaxed">
                  {metric.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Interactive "What You Can Ask This Assistant" Bridge */}
        <section
          aria-labelledby="ask-assistant-heading"
          className="rounded-3xl border border-indigo-500/25 bg-gradient-to-br from-indigo-950/60 via-slate-900 to-slate-900 p-6 sm:p-8"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wide text-indigo-300">
                Interactive Portfolio RAG
              </span>
              <h2
                id="ask-assistant-heading"
                className="text-xl font-semibold text-white mt-1"
              >
                What You Can Ask This Assistant
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
                Click any prompt below to jump straight into the AI Assistant with that question
                pre-filled—or open the chat workspace to explore freely.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('chat')}
              className="self-start sm:self-auto shrink-0 px-4 py-2 rounded-xl bg-indigo-500 text-white text-xs font-medium hover:bg-indigo-400 transition-colors cursor-pointer"
            >
              Open AI Assistant →
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3">
            {ASSISTANT_CAPABILITIES.map((cap) => (
              <div
                key={cap.title}
                className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4"
              >
                <h3 className="text-xs font-semibold text-slate-100">{cap.title}</h3>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                  {cap.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-2.5">
              Click-to-Ask Starter Prompts
            </p>
            <div className="flex flex-wrap gap-2">
              {LANDING_STARTER_PROMPTS.map((item) => (
                <button
                  key={item.prompt}
                  type="button"
                  onClick={() => onAskAssistant(item.prompt, item.scope)}
                  className="text-left rounded-xl border border-slate-700/80 bg-slate-950/80 hover:border-indigo-400/60 hover:bg-indigo-950/50 px-3 py-2 text-xs text-slate-200 hover:text-white transition-colors cursor-pointer"
                >
                  <span className="text-indigo-400 font-semibold mr-1.5">Ask →</span>
                  {item.prompt}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Featured Projects (2x2 Desktop Grid) */}
        <section id="projects" aria-labelledby="projects-heading" className="scroll-mt-6">
          <div className="mb-5">
            <h2 id="projects-heading" className="text-xl font-semibold text-white">
              Featured Projects
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Four core production and portfolio systems spanning spatial computer vision,
              enterprise multi-agent AI, React design systems, and zero-cost RAG architecture.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {FEATURED_PROJECTS.map((project) => {
              const isExpanded = Boolean(expandedProjects[project.id]);
              const visibleHighlights = isExpanded
                ? project.highlights
                : project.highlights.slice(0, 2);

              return (
                <article
                  key={project.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900/85 p-5 sm:p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <span className="text-[11px] font-medium text-indigo-300">
                        {project.category}
                      </span>
                      {project.badge && (
                        <span className="shrink-0 rounded-full bg-slate-800 border border-slate-700 px-2.5 py-0.5 text-[10px] font-semibold text-slate-200">
                          {project.badge}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-1.5 text-base sm:text-lg font-semibold text-white">
                      {project.title}
                    </h3>

                    <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {project.summary}
                    </p>

                    <ul className="mt-3.5 list-disc pl-4 space-y-2 text-xs text-slate-300 leading-relaxed">
                      {visibleHighlights.map((point, idx) => (
                        <li key={idx}>{point}</li>
                      ))}
                    </ul>

                    {project.highlights.length > 2 && (
                      <button
                        type="button"
                        onClick={() => toggleProjectDetails(project.id)}
                        className="mt-2.5 text-xs font-medium text-indigo-300 hover:text-indigo-200 cursor-pointer"
                      >
                        {isExpanded
                          ? 'Show fewer highlights'
                          : `Show all ${project.highlights.length} architecture highlights`}
                      </button>
                    )}

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {project.techTags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-slate-700/80 bg-slate-950/70 px-2 py-0.5 text-[11px] text-slate-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-800 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onAskAssistant(project.askPrompt, project.askScope)}
                      className="px-3.5 py-2 rounded-xl bg-indigo-500 text-white text-xs font-medium hover:bg-indigo-400 transition-colors cursor-pointer"
                    >
                      Ask AI about this project
                    </button>

                    {project.secondaryAction && (
                      <button
                        type="button"
                        onClick={() => onNavigate(project.secondaryAction!.view)}
                        className="px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-800/80 text-slate-200 text-xs font-medium hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        {project.secondaryAction.label} →
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* 5. Categorized Tech Stack (3 Columns) */}
        <section id="tech-stack" aria-labelledby="stack-heading" className="scroll-mt-6">
          <div className="mb-5">
            <h2 id="stack-heading" className="text-xl font-semibold text-white">
              Core Tech Stack
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Production tools and frameworks used daily across frontend, backend, AI/RAG, and CI/CD.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {TECH_STACK_GROUPS.map((group) => (
              <div
                key={group.title}
                className="rounded-2xl border border-slate-800 bg-slate-900/85 p-5"
              >
                <h3 className="text-sm font-semibold text-white">{group.title}</h3>
                <p className="text-xs text-slate-400 mt-0.5">{group.subtitle}</p>
                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {group.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg border border-slate-700/80 bg-slate-950/70 px-2.5 py-1 text-xs font-medium text-slate-300"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 6. Education & Incubation Timeline */}
        <section id="education" aria-labelledby="education-heading" className="scroll-mt-6">
          <div className="mb-5">
            <h2 id="education-heading" className="text-xl font-semibold text-white">
              Education &amp; Incubation Exposure
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/85 divide-y divide-slate-800">
            {EDUCATION_TIMELINE.map((item) => (
              <div
                key={item.institution}
                className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5"
              >
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-300">
                    {item.level}
                  </p>
                  <h3 className="mt-0.5 text-sm font-semibold text-white">
                    {item.institution}
                  </h3>
                  {item.notes && (
                    <p className="mt-1 text-xs text-slate-400 leading-relaxed max-w-2xl">
                      {item.notes}
                    </p>
                  )}
                </div>
                <span className="self-start shrink-0 rounded-full border border-slate-700 bg-slate-950/70 px-3 py-1 text-xs font-semibold text-slate-200">
                  {item.score}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* 7. Footer */}
        <footer className="pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <div>
            <p className="font-semibold text-slate-200">
              Tanish Gupta — Interactive Engineering Portfolio
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Built with React 19, TypeScript, Vite, Tailwind CSS v4, FastAPI, and PostgreSQL
              (pgvector).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('chat')}
              className="px-3.5 py-1.5 rounded-lg bg-indigo-500 text-white font-medium hover:bg-indigo-400 transition-colors cursor-pointer"
            >
              Open AI Assistant
            </button>
            <button
              type="button"
              onClick={() => onNavigate('enterprise-ui')}
              className="px-3.5 py-1.5 rounded-lg border border-slate-700 bg-slate-900 text-slate-200 font-medium hover:bg-slate-800 transition-colors cursor-pointer"
            >
              View Enterprise UI
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
