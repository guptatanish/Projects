import type { ReactNode } from 'react';

interface ChatEmptyStateProps {
  composer: ReactNode;
}

export function ChatLoadingSkeleton() {
  return (
    <div
      aria-label="Loading conversation"
      className="flex-1 overflow-y-auto px-4 py-8"
    >
      <div className="max-w-3xl mx-auto space-y-5 animate-pulse">
        <div className="flex justify-end">
          <div className="h-11 w-64 rounded-2xl bg-slate-200/80" />
        </div>
        <div className="flex items-start gap-3">
          <div className="h-7 w-7 rounded-full bg-slate-200 shrink-0" />
          <div className="flex-1 max-w-xl space-y-2.5 rounded-2xl border border-slate-100 bg-slate-50 p-4">
            <div className="h-3.5 w-3/4 rounded bg-slate-200" />
            <div className="h-3.5 w-full rounded bg-slate-200" />
            <div className="h-3.5 w-5/6 rounded bg-slate-200" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ChatEmptyState({ composer }: ChatEmptyStateProps) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 overflow-y-auto">
      <div className="max-w-xl w-full text-center mb-5">
        <p className="text-2xl font-semibold tracking-tight text-slate-900">
          Ask anything about Tanish&apos;s work &amp; profile
        </p>
        <p className="text-sm text-slate-500 mt-1.5">
          Grounded multi-agent RAG over projects, system architecture, skills, and education.
        </p>
      </div>

      {composer}

      <p className="mt-4 max-w-xl text-center text-[11px] text-slate-400">
        AI responses are grounded in Tanish Gupta&apos;s portfolio knowledge base and may occasionally summarize details.
      </p>
    </div>
  );
}