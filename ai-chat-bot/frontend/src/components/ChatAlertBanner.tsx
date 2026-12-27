import type { ChatDetailLevel, ProfileScopeFilter } from '../types/chat';

export interface BannerAlertState {
  code: string;
  message: string;
  severity: 'rate-limit' | 'error' | 'info';
  requestId?: string;
  retryPrompt?: string;
  retryConversationId?: number | null;
  retryScope?: ProfileScopeFilter;
  retryDetailLevel?: ChatDetailLevel;
}

interface ChatAlertBannerProps {
  alert: BannerAlertState | null;
  rateLimitSecondsLeft: number;
  onRetry?: () => void;
  onDismiss: () => void;
}

function getFriendlyTitle(alert: BannerAlertState): string {
  if (alert.severity === 'rate-limit') return 'Rate limit reached';
  switch (alert.code) {
    case 'NETWORK_ERROR':
    case 'BAD_GATEWAY':
      return 'Connection issue';
    case 'AI_TIMEOUT':
      return 'Request timed out';
    case 'AI_UNAVAILABLE':
      return 'Service temporarily unavailable';
    case 'FORBIDDEN':
    case 'CSRF_ORIGIN_REJECTED':
      return 'Access denied';
    case 'UNAUTHORIZED':
      return 'Session expired';
    default:
      return 'Request error';
  }
}

export function ChatAlertBanner({
  alert,
  rateLimitSecondsLeft,
  onRetry,
  onDismiss,
}: ChatAlertBannerProps) {
  if (!alert) return null;

  const isRateLimit = alert.severity === 'rate-limit';
  const containerClasses = isRateLimit
    ? 'border-amber-500/30 bg-amber-500/15 text-amber-200'
    : alert.severity === 'info'
      ? 'border-slate-700 bg-slate-900 text-slate-200'
      : 'border-rose-500/30 bg-rose-500/15 text-rose-200';

  return (
    <div role="alert" className={`shrink-0 border-b px-4 py-2.5 ${containerClasses}`}>
      <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="min-w-0 flex-1">
          <span className="font-semibold mr-1.5">{getFriendlyTitle(alert)}:</span>
          <span>{alert.message}</span>
          {isRateLimit && rateLimitSecondsLeft > 0 && (
            <span className="ml-2 inline-flex items-center rounded-full bg-amber-400/20 border border-amber-400/30 px-2 py-0.5 text-[11px] font-semibold text-amber-100">
              Ready in {rateLimitSecondsLeft}s
            </span>
          )}
          {alert.requestId && (
            <span className="ml-2 text-[11px] opacity-75 font-mono">
              Ref: {alert.requestId}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {alert.retryPrompt && rateLimitSecondsLeft === 0 && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="px-2.5 py-1 rounded-md bg-indigo-500 text-white font-medium hover:bg-indigo-400 transition-colors cursor-pointer"
            >
              Retry
            </button>
          )}

          <button
            type="button"
            onClick={onDismiss}
            className="font-medium underline opacity-80 hover:opacity-100 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
