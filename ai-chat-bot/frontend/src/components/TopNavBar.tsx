// Persistent Top Navigation Bar — Switches between Overview (/), AI Assistant (/chat), and Enterprise UI (/enterprise-ui)

export type AppView = 'overview' | 'chat' | 'enterprise-ui';

interface TopNavBarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
}

const NAV_ITEMS: { id: AppView; label: string; shortLabel: string }[] = [
  { id: 'overview', label: 'Overview', shortLabel: 'Overview' },
  { id: 'chat', label: 'AI Assistant', shortLabel: 'AI Chat' },
  { id: 'enterprise-ui', label: 'Enterprise UI', shortLabel: 'UI Kit' },
];

export function TopNavBar({ activeView, onSelectView }: TopNavBarProps) {
  return (
    <nav
      aria-label="Primary workspace navigation"
      className="h-14 shrink-0 border-b border-slate-200 bg-white/95 backdrop-blur px-3 sm:px-6 flex items-center justify-between gap-3 z-30"
    >
      {/* Left: Brand Identity */}
      <button
        type="button"
        onClick={() => onSelectView('overview')}
        className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
      >
        <span className="h-8 w-8 rounded-lg bg-slate-900 text-white text-xs font-semibold flex items-center justify-center shrink-0 group-hover:bg-slate-800 transition-colors">
          TG
        </span>
        <div className="min-w-0 leading-tight">
          <p className="text-sm font-semibold text-slate-900 truncate">
            Tanish Gupta
          </p>
          <p className="hidden sm:block text-[11px] text-slate-500 truncate">
            Frontend &amp; Full-Stack Engineer
          </p>
        </div>
      </button>

      {/* Center / Right: 3-View Switcher */}
      <div
        role="tablist"
        aria-label="Application views"
        className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100/80 p-1 gap-0.5 shrink-0"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectView(item.id)}
              className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
              }`}
            >
              <span className="hidden sm:inline">{item.label}</span>
              <span className="sm:hidden">{item.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Right CTA on desktop when viewing Overview or Enterprise UI */}
      <div className="hidden md:flex items-center shrink-0">
        {activeView !== 'chat' ? (
          <button
            type="button"
            onClick={() => onSelectView('chat')}
            className="px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 transition-colors cursor-pointer"
          >
            Launch AI Assistant
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Interactive RAG Mode
          </span>
        )}
      </div>
    </nav>
  );
}
