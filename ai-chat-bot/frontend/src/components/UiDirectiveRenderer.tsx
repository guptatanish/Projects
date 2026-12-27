// Phase 10 Structured UI Directive Renderer — Renders up to 2 backend-frozen blocks in native Tailwind

import type {
  UiDirectiveBlock,
  UiDirectiveStep,
  UiRenderDirective,
} from '../types/chat';
import { MarkdownContent } from '../utils/markdown';
import { ErrorBoundary } from './ErrorBoundary';

interface UiDirectiveRendererProps {
  directive?: UiRenderDirective | null;
}

function clampPercentage(rawValue: unknown): number {
  const numeric = typeof rawValue === 'number' ? rawValue : Number(rawValue);
  if (!Number.isFinite(numeric)) return 0;
  return Math.min(100, Math.max(0, numeric));
}

function renderStepStatusBadge(status?: string | null) {
  const normalized = (status ?? '').toLowerCase();
  if (normalized === 'completed') {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
        Completed
      </span>
    );
  }
  if (normalized === 'current') {
    return (
      <span className="inline-flex items-center rounded-full bg-indigo-500/15 border border-indigo-400/30 px-2 py-0.5 text-[10px] font-semibold text-indigo-300">
        Current
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-slate-800 border border-slate-700 px-2 py-0.5 text-[10px] font-medium text-slate-300">
      Upcoming
    </span>
  );
}

function DirectiveBlockCard({ block }: { block: UiDirectiveBlock }) {
  const title = block.title?.trim() || 'Summary';
  const subtitle = block.subtitle?.trim() || null;
  const badge = block.badge?.trim() || null;

  switch (block.component) {
    case 'accordion': {
      const sections = Array.isArray(block.sections) ? block.sections : [];
      return (
        <section
          aria-label={title}
          className="rounded-xl border border-slate-800 bg-slate-950/80 overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-3.5 py-2">
            <div className="min-w-0">
              <h4 className="text-xs font-semibold text-white truncate">{title}</h4>
              {subtitle && (
                <p className="text-[11px] text-slate-400 truncate">{subtitle}</p>
              )}
            </div>
            {badge && (
              <span className="shrink-0 rounded-full bg-slate-800 border border-slate-700 px-2 py-0.5 text-[10px] font-medium text-slate-200">
                {badge}
              </span>
            )}
          </div>

          <div className="divide-y divide-slate-800">
            {sections.map((section, idx) => (
              <details key={`${section.title}-${idx}`} className="group px-3.5 py-2.5">
                <summary className="cursor-pointer list-none text-xs font-medium text-slate-200 hover:text-white flex items-center justify-between gap-2">
                  <span>{section.title || `Section ${idx + 1}`}</span>
                  <span
                    aria-hidden="true"
                    className="text-[11px] text-slate-500 transition-transform group-open:rotate-90"
                  >
                    ▸
                  </span>
                </summary>
                <div className="mt-2 text-xs text-slate-300">
                  <MarkdownContent content={section.content ?? ''} compact />
                </div>
              </details>
            ))}
          </div>
        </section>
      );
    }

    case 'card': {
      const items = Array.isArray(block.items) ? block.items : [];
      return (
        <section
          aria-label={title}
          className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 space-y-2"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h4 className="text-xs font-semibold text-white">{title}</h4>
              {subtitle && (
                <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>
              )}
            </div>
            {badge && (
              <span className="shrink-0 rounded-full bg-indigo-500/15 border border-indigo-400/30 px-2 py-0.5 text-[10px] font-medium text-indigo-300">
                {badge}
              </span>
            )}
          </div>

          {items.length > 0 && (
            <ul className="list-disc pl-5 space-y-1 text-xs text-slate-300">
              {items.map((item, idx) => (
                <li key={`${idx}-${item.slice(0, 24)}`} className="leading-relaxed">
                  {item}
                </li>
              ))}
            </ul>
          )}
        </section>
      );
    }

    case 'data_table': {
      const columns = Array.isArray(block.columns) ? block.columns : [];
      const rows = Array.isArray(block.rows) ? block.rows : [];
      return (
        <section
          aria-label={title}
          className="rounded-xl border border-slate-800 bg-slate-950/80 overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-3.5 py-2">
            <div className="min-w-0">
              <h4 className="text-xs font-semibold text-white truncate">{title}</h4>
              {subtitle && (
                <p className="text-[11px] text-slate-400 truncate">{subtitle}</p>
              )}
            </div>
            {badge && (
              <span className="shrink-0 rounded-full bg-slate-800 border border-slate-700 px-2 py-0.5 text-[10px] font-medium text-slate-200">
                {badge}
              </span>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              {columns.length > 0 && (
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900/60 text-slate-400">
                    {columns.map((col, idx) => (
                      <th key={`${col}-${idx}`} className="px-3 py-2 font-semibold whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody className="divide-y divide-slate-800/80 text-slate-200">
                {rows.map((row, rIdx) => {
                  const safeRow = Array.isArray(row) ? row : [];
                  const colCount = Math.max(columns.length, safeRow.length);
                  return (
                    <tr key={rIdx} className="hover:bg-slate-900/60">
                      {Array.from({ length: colCount }).map((_, cIdx) => {
                        const cell = safeRow[cIdx];
                        return (
                          <td key={cIdx} className="px-3 py-2 align-top">
                            {cell === null || cell === undefined ? '—' : String(cell)}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      );
    }

    case 'progress_bar': {
      const metrics = Array.isArray(block.metrics) ? block.metrics : [];
      return (
        <section
          aria-label={title}
          className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h4 className="text-xs font-semibold text-white">{title}</h4>
              {subtitle && (
                <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>
              )}
            </div>
            {badge && (
              <span className="shrink-0 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                {badge}
              </span>
            )}
          </div>

          <div className="space-y-2.5">
            {metrics.map((metric, idx) => {
              const pct = clampPercentage(metric.value);
              return (
                <div key={`${metric.label}-${idx}`} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-200 truncate">
                      {metric.label}
                    </span>
                    <span className="shrink-0 font-semibold text-white tabular-nums">
                      {pct}%
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={metric.label}
                    className="h-2 w-full overflow-hidden rounded-full bg-slate-800"
                  >
                    <div
                      className="h-full rounded-full bg-indigo-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  {metric.caption && (
                    <p className="text-[11px] text-slate-400">{metric.caption}</p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      );
    }

    case 'stepper': {
      const steps: UiDirectiveStep[] = Array.isArray(block.steps) ? block.steps : [];
      return (
        <section
          aria-label={title}
          className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h4 className="text-xs font-semibold text-white">{title}</h4>
              {subtitle && (
                <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>
              )}
            </div>
            {badge && (
              <span className="shrink-0 rounded-full bg-slate-800 border border-slate-700 px-2 py-0.5 text-[10px] font-medium text-slate-200">
                {badge}
              </span>
            )}
          </div>

          <ol className="space-y-2.5">
            {steps.map((step, idx) => (
              <li
                key={`${step.label}-${idx}`}
                className="flex items-start gap-3 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-500 text-[10px] font-semibold text-white">
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-white">
                      {step.label}
                    </span>
                    {renderStepStatusBadge(step.status)}
                  </div>
                  {step.description && (
                    <p className="mt-0.5 text-[11px] text-slate-400 leading-relaxed">
                      {step.description}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>
      );
    }

    default:
      return null;
  }
}

export function UiDirectiveRenderer({ directive }: UiDirectiveRendererProps) {
  if (!directive?.should_render || !Array.isArray(directive.blocks) || directive.blocks.length === 0) {
    return null;
  }

  const cappedBlocks = directive.blocks.slice(0, 2);
  const summaryTitle = directive.summary_title?.trim() || null;

  return (
    <ErrorBoundary
      compact
      fallbackTitle="Could not display structured UI block."
      fallbackMessage="The text reply above is still intact."
    >
      <div className="mt-3 space-y-2.5" aria-label="Structured response sections">
        {summaryTitle && (
          <p className="px-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            {summaryTitle}
          </p>
        )}
        {cappedBlocks.map((block, idx) => (
          <ErrorBoundary
            key={`${block.component}-${idx}`}
            compact
            fallbackTitle={`Skipped unsupported ${String(block?.component ?? 'UI')} block.`}
          >
            <DirectiveBlockCard block={block} />
          </ErrorBoundary>
        ))}
      </div>
    </ErrorBoundary>
  );
}
