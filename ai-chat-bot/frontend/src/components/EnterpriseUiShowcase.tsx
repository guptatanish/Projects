// Enterprise UI Showcase Page (/enterprise-ui) — 40-module catalog + full-screen Storybook 8 launcher

import type { ProfileScopeFilter } from '../types/chat';
import type { AppView } from './TopNavBar';

interface EnterpriseUiShowcaseProps {
  onNavigate: (view: AppView) => void;
  onAskAssistant: (prompt: string, scope?: ProfileScopeFilter) => void;
}

interface ModuleCategory {
  title: string;
  count: number;
  description: string;
  modules: string[];
}

const LIBRARY_METRICS = [
  { value: '40', label: 'Total Modules', detail: '34 core UI components + 6 building blocks' },
  { value: '18.00 kB', label: 'Gzipped ESM', detail: 'Tree-shakeable ESM, CJS, CSS tokens & .d.ts' },
  { value: '4', label: 'Runtime Deps', detail: 'Zero heavy third-party UI wrapper bloat' },
  { value: 'Storybook 8', label: 'Interactive Docs', detail: 'Live stories, Color & Typography MDX tokens' },
];

const ARCHITECTURE_HIGHLIGHTS = [
  {
    title: 'Native React 19 + WAI-ARIA',
    description:
      'Authored directly in React 19 and TypeScript with semantic keyboard navigation, focus handling, and inline SVGs—avoiding opaque wrapper libraries.',
  },
  {
    title: 'Runtime Hex Theming (Tailwind CSS v4)',
    description:
      'Solves Tailwind CSS v4 build-time JIT purging for dynamic brand colors via inline style routing (isCssColorValue) while keeping utility classes lean.',
  },
  {
    title: 'Dark-Mode Contrast Guard',
    description:
      'Includes a MutationObserver-backed .dark ancestor contrast handler in components like ProgressBar and RadioGroup for predictable contrast across host apps.',
  },
  {
    title: 'Custom Grid DateTimePicker',
    description:
      'Explicit CSS Grid layout featuring HH:MM:SS time controls, AM/PM selection, and clickable Month/Year selector views.',
  },
];

const MODULE_CATEGORIES: ModuleCategory[] = [
  {
    title: 'Forms & Inputs',
    count: 12,
    description: 'Accessible inputs, pickers, selection controls, and file upload surfaces.',
    modules: [
      'Input',
      'NumericInput',
      'Textarea',
      'SearchInput',
      'Select',
      'ComboBox',
      'Checkbox',
      'RadioGroup',
      'Toggle',
      'Slider',
      'DateTimePicker',
      'FileUpload',
    ],
  },
  {
    title: 'Actions & Navigation',
    count: 7,
    description: 'Primary triggers, menus, step flows, and structured workspace navigation.',
    modules: [
      'Button',
      'ButtonGroup',
      'Breadcrumb',
      'OverflowMenu',
      'SideNav',
      'Stepper',
      'Tabs',
    ],
  },
  {
    title: 'Data Display & Layout',
    count: 8,
    description: 'Structured tables, accordions, cards, tags, and status indicators.',
    modules: [
      'Accordion',
      'Avatar',
      'Badge',
      'Card',
      'Chip',
      'DataTable',
      'Rating',
      'SlideIndicator',
    ],
  },
  {
    title: 'Feedback & Overlays',
    count: 7,
    description: 'Alerts, dialogs, progress bars, loading skeletons, and contextual tips.',
    modules: [
      'Banner',
      'Dialog',
      'ProgressBar',
      'Skeleton',
      'Spinner',
      'ToastNotification',
      'Tooltip',
    ],
  },
  {
    title: 'Foundational Building Blocks',
    count: 6,
    description: 'Low-level composable primitives shared across complex UI surfaces.',
    modules: ['Collapsible', 'Divider', 'Drawer', 'List', 'Modal', 'Popover'],
  },
];

function resolveStorybookUrl(): string | null {
  const configured = (import.meta.env.VITE_STORYBOOK_URL as string | undefined)?.trim();
  const candidate = configured || (import.meta.env.DEV ? 'http://localhost:6006' : '');
  if (!candidate) return null;

  const lower = candidate.toLowerCase();
  if (lower.startsWith('https://') || lower.startsWith('http://')) {
    return candidate;
  }
  return null;
}

export function EnterpriseUiShowcase({
  onNavigate,
  onAskAssistant,
}: EnterpriseUiShowcaseProps) {
  const storybookUrl = resolveStorybookUrl();

  return (
    <div className="h-full overflow-y-auto bg-slate-950 text-slate-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
        {/* Hero Banner + Live Storybook Launcher */}
        <section className="rounded-3xl border border-slate-800 bg-slate-900/90 p-6 sm:p-10 shadow-lg shadow-black/20">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium mb-4">
            <span className="inline-flex items-center rounded-full bg-indigo-500/15 border border-indigo-400/30 px-3 py-1 text-indigo-300">
              React 19 • TypeScript • Tailwind CSS v4
            </span>
            <span className="inline-flex items-center rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-emerald-300">
              Vite Library Mode + Storybook 8
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
            Enterprise Ready Design Base (
            <code className="font-mono text-indigo-300">enterprise-ui</code>)
          </h1>

          <p className="mt-3.5 max-w-3xl text-sm sm:text-base text-slate-300 leading-relaxed">
            A self-contained component library and design system featuring 34 UI components and 6
            foundational building blocks. Deployed as a standalone interactive Storybook 8 workbench
            so you can inspect props, live states, dark-mode contrast, and color/typography tokens
            full-screen.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {storybookUrl ? (
              <a
                href={storybookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-500 text-white text-sm font-medium hover:bg-indigo-400 transition-colors"
              >
                <span>Open Live Storybook</span>
                <span aria-hidden="true">↗</span>
              </a>
            ) : (
              <span className="inline-flex items-center px-4 py-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs font-medium text-amber-200">
                Live Storybook URL will activate once VITE_STORYBOOK_URL is configured
              </span>
            )}

            <button
              type="button"
              onClick={() =>
                onAskAssistant(
                  'Explain the architecture, bundling (18 kB gzipped), runtime hex theming, and accessibility patterns in enterprise-ui.',
                  'projects'
                )
              }
              className="px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-800/80 text-slate-100 text-sm font-medium hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Ask AI About enterprise-ui
            </button>

            <button
              type="button"
              onClick={() => onNavigate('overview')}
              className="px-4 py-2.5 rounded-xl text-slate-400 text-sm font-medium hover:text-white transition-colors cursor-pointer"
            >
              ← Back to Overview
            </button>
          </div>

          {storybookUrl && (
            <p className="mt-3 text-[11px] text-slate-400">
              Opens in a dedicated full-screen tab ({storybookUrl}).
            </p>
          )}
        </section>

        {/* Key Library Metrics */}
        <section aria-label="Design system metrics">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {LIBRARY_METRICS.map((metric) => (
              <div
                key={metric.label}
                className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4"
              >
                <p className="text-xl font-bold tracking-tight text-white">{metric.value}</p>
                <p className="mt-1 text-xs font-semibold text-indigo-300">{metric.label}</p>
                <p className="mt-1.5 text-[11px] text-slate-400 leading-relaxed">
                  {metric.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Engineering Highlights */}
        <section aria-labelledby="ui-highlights-heading">
          <h2 id="ui-highlights-heading" className="text-lg font-semibold text-white mb-4">
            Key Engineering Highlights
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ARCHITECTURE_HIGHLIGHTS.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-800 bg-slate-900/85 p-5"
              >
                <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Complete 40-Module Catalog */}
        <section aria-labelledby="module-catalog-heading">
          <div className="mb-4">
            <h2 id="module-catalog-heading" className="text-lg font-semibold text-white">
              40-Module Component &amp; Primitive Catalog
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Every module ships with TypeScript declarations, CVA variants, Storybook 8 stories,
              and Vitest + React Testing Library coverage.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {MODULE_CATEGORIES.map((category) => (
              <div
                key={category.title}
                className="rounded-2xl border border-slate-800 bg-slate-900/85 p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white">{category.title}</h3>
                    <span className="rounded-full bg-slate-800 border border-slate-700 px-2 py-0.5 text-[11px] font-semibold text-slate-200">
                      {category.count}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{category.description}</p>
                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {category.modules.map((mod) => (
                      <span
                        key={mod}
                        className="rounded-md border border-slate-700/80 bg-slate-950/70 px-2 py-0.5 text-[11px] font-mono text-slate-300"
                      >
                        {mod}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
