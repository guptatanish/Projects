export type BackendStatus = 'checking' | 'online' | 'degraded' | 'offline';

interface ChatHeaderProps {
  title: string;
  backendStatus: BackendStatus;
  userDisplayName: string;
  sidebarOpen: boolean;
  onOpenMobileDrawer: () => void;
  onOpenSidebar: () => void;
  onNewThread: () => void;
  onCheckHealth: () => void;
  onLogout: () => void;
}

const STATUS_BADGE: Record<BackendStatus, { label: string; className: string }> = {
  online: {
    label: 'online',
    className: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30',
  },
  degraded: {
    label: 'degraded (DB)',
    className: 'bg-amber-500/15 text-amber-200 border border-amber-500/30',
  },
  offline: {
    label: 'offline',
    className: 'bg-rose-500/15 text-rose-300 border border-rose-500/30',
  },
  checking: {
    label: 'checking',
    className: 'bg-slate-800 text-slate-300 border border-slate-700',
  },
};

export function ChatHeader({
  title,
  backendStatus,
  userDisplayName,
  sidebarOpen,
  onOpenMobileDrawer,
  onOpenSidebar,
  onNewThread,
  onCheckHealth,
  onLogout,
}: ChatHeaderProps) {
  const statusBadge = STATUS_BADGE[backendStatus];

  return (
    <header className="h-14 shrink-0 border-b border-slate-800 px-4 flex items-center justify-between bg-slate-900/80">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileDrawer}
          className="md:hidden px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer"
        >
          Menu
        </button>

        {!sidebarOpen && (
          <button
            type="button"
            onClick={onOpenSidebar}
            className="hidden md:inline-flex px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer"
          >
            Chats
          </button>
        )}

        <h1 className="text-sm font-semibold text-white truncate">{title}</h1>

        <span
          className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-medium ${statusBadge.className}`}
        >
          {statusBadge.label}
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <span className="hidden sm:inline text-[11px] text-slate-400 max-w-40 truncate">
          {userDisplayName}
        </span>

        <button
          type="button"
          onClick={onNewThread}
          className="hidden sm:inline-flex px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer"
        >
          New Thread
        </button>

        <button
          type="button"
          onClick={onCheckHealth}
          className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer"
        >
          Health
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer"
        >
          Logout
        </button>
      </div>
    </header>
  );
}
