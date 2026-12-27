// Persistent Top Navigation Bar — Overview (/), AI Assistant (/chat), Enterprise UI (/enterprise-ui) + Sun/Moon Theme Slider

export type AppView = 'overview' | 'chat' | 'enterprise-ui';
export type AppTheme = 'dark' | 'light';

interface TopNavBarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  theme: AppTheme;
  onToggleTheme: () => void;
}

const NAV_ITEMS: { id: AppView; label: string; shortLabel: string }[] = [
  { id: 'overview', label: 'Overview', shortLabel: 'Overview' },
  { id: 'chat', label: 'AI Assistant', shortLabel: 'AI Chat' },
  { id: 'enterprise-ui', label: 'Enterprise UI', shortLabel: 'UI Kit' },
];

function SunIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </svg>
  );
}

function MoonIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  );
}

export function TopNavBar({
  activeView,
  onSelectView,
  theme,
  onToggleTheme,
}: TopNavBarProps) {
  const isDark = theme === 'dark';

  return (
    <nav
      aria-label="Primary workspace navigation"
      className="h-14 shrink-0 border-b border-slate-800 bg-slate-950/90 backdrop-blur px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-3 z-30"
    >
      {/* Left: Brand Identity */}
      <button
        type="button"
        onClick={() => onSelectView('overview')}
        className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
      >
        <span className="h-8 w-8 rounded-lg bg-indigo-500 text-white text-xs font-semibold flex items-center justify-center shrink-0 group-hover:bg-indigo-400 transition-colors">
          TG
        </span>
        <div className="min-w-0 leading-tight">
          <p className="text-sm font-semibold text-slate-100 truncate">
            Tanish Gupta
          </p>
          <p className="hidden sm:block text-[11px] text-slate-400 truncate">
            Frontend &amp; Full-Stack Engineer
          </p>
        </div>
      </button>

      {/* Center: 3-View Switcher + Sun/Moon Theme Slider right beside it */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <div
          role="tablist"
          aria-label="Application views"
          className="inline-flex items-center rounded-xl border border-slate-800 bg-slate-900 p-1 gap-0.5 shrink-0"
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
                    ? 'bg-slate-800 text-white shadow-2xs ring-1 ring-slate-700'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                }`}
              >
                <span className="hidden sm:inline">{item.label}</span>
                <span className="sm:hidden">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Dark / Light Mode Slider Toggle */}
        <button
          type="button"
          role="switch"
          aria-checked={isDark}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          onClick={onToggleTheme}
          className="relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border border-slate-700 bg-slate-900 p-1 transition-colors hover:border-indigo-400/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 cursor-pointer"
        >
          {/* Background Track Icons */}
          <span className="flex w-full items-center justify-between px-1 pointer-events-none">
            <SunIcon
              className={`h-3.5 w-3.5 transition-opacity ${
                isDark ? 'text-slate-400 opacity-70' : 'opacity-0'
              }`}
            />
            <MoonIcon
              className={`h-3.5 w-3.5 transition-opacity ${
                isDark ? 'opacity-0' : 'text-slate-500 opacity-75'
              }`}
            />
          </span>

          {/* Sliding Thumb with Active Sun / Moon Icon */}
          <span
            className={`absolute left-1 flex h-6 w-6 items-center justify-center rounded-full shadow-sm transition-transform duration-200 ${
              isDark
                ? 'translate-x-6 bg-indigo-500 text-white'
                : 'translate-x-0 bg-amber-500 text-white'
            }`}
          >
            {isDark ? (
              <MoonIcon className="h-3.5 w-3.5" />
            ) : (
              <SunIcon className="h-3.5 w-3.5" />
            )}
          </span>
        </button>
      </div>

      {/* Right CTA on desktop when viewing Overview or Enterprise UI */}
      <div className="hidden md:flex items-center shrink-0">
        {activeView !== 'chat' ? (
          <button
            type="button"
            onClick={() => onSelectView('chat')}
            className="px-3.5 py-1.5 rounded-lg bg-indigo-500 text-white text-xs font-medium hover:bg-indigo-400 transition-colors cursor-pointer"
          >
            Launch AI Assistant
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Interactive RAG Mode
          </span>
        )}
      </div>
    </nav>
  );
}
