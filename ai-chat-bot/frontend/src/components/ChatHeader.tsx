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
    className: 'bg-emerald-100 text-emerald-800',
  },
  degraded: {
    label: 'degraded (DB)',
    className: 'bg-amber-100 text-amber-900',
  },
  offline: {
    label: 'offline',
    className: 'bg-rose-100 text-rose-800',
  },
  checking: {
    label: 'checking',
    className: 'bg-slate-200 text-slate-700',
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
    <header className="h-14 shrink-0 border-b border-slate-200/80 px-4 flex items-center justify-between bg-slate-50/70">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileDrawer}
          className="md:hidden px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          Menu
        </button>

        {!sidebarOpen && (
          <button
            type="button"
            onClick={onOpenSidebar}
            className="hidden md:inline-flex px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Chats
          </button>
        )}

        <h1 className="text-sm font-semibold text-slate-900 truncate">{title}</h1>

        <span
          className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-medium ${statusBadge.className}`}
        >
          {statusBadge.label}
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <span className="hidden sm:inline text-[11px] text-slate-500 max-w-40 truncate">
          {userDisplayName}
        </span>

        <button
          type="button"
          onClick={onNewThread}
          className="hidden sm:inline-flex px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          New Thread
        </button>

        <button
          type="button"
          onClick={onCheckHealth}
          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          Health
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          Logout
        </button>
      </div>
    </header>
  );
}