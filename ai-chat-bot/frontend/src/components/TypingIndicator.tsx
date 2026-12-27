// Phase 10 Typing Indicator — Spinner + Skeleton + >5s Render cold-start hint

import { useEffect, useState } from 'react';

export function TypingIndicator() {
  const [showColdStartHint, setShowColdStartHint] = useState<boolean>(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowColdStartHint(true);
    }, 5000);

    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Assistant is generating a response"
      className="flex items-start gap-3"
    >
      {/* Assistant Avatar */}
      <div className="h-8 w-8 rounded-full bg-indigo-500 text-white text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 select-none">
        AI
      </div>

      {/* Loading Bubble with Spinner + Skeleton Lines */}
      <div className="flex-1 max-w-md rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="h-4 w-4 rounded-full border-2 border-slate-700 border-t-indigo-400 animate-spin shrink-0"
          />
          <span className="text-xs font-medium text-slate-300">
            Generating grounded response…
          </span>
        </div>

        {showColdStartHint && (
          <p className="mt-2 text-[11px] text-slate-400 leading-relaxed">
            Waking up the server—first visit or idle spin-up can take up to 30–50 seconds.
          </p>
        )}

        {/* Skeleton Preview Lines */}
        <div className="mt-3 space-y-2 animate-pulse" aria-hidden="true">
          <div className="h-2.5 w-11/12 rounded bg-slate-800" />
          <div className="h-2.5 w-4/5 rounded bg-slate-800" />
          <div className="h-2.5 w-2/3 rounded bg-slate-800" />
        </div>
      </div>
    </div>
  );
}
