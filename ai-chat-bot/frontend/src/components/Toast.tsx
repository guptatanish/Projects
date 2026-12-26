export type ToastTone = 'success' | 'warning' | 'error' | 'info';

export interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastProps {
  toast: ToastState | null;
  onDismiss?: () => void;
}

const TONE_CLASSES: Record<ToastTone, string> = {
  success: 'border-emerald-200 bg-emerald-950 text-emerald-50',
  warning: 'border-amber-300 bg-amber-950 text-amber-50',
  error: 'border-rose-300 bg-rose-950 text-rose-50',
  info: 'border-slate-700 bg-slate-900 text-white',
};

const DOT_CLASSES: Record<ToastTone, string> = {
  success: 'bg-emerald-400',
  warning: 'bg-amber-400',
  error: 'bg-rose-400',
  info: 'bg-sky-400',
};

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  return (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-xs font-medium shadow-lg ${TONE_CLASSES[toast.tone]}`}
    >
      <span className={`h-2 w-2 shrink-0 rounded-full ${DOT_CLASSES[toast.tone]}`} />
      <span>{toast.message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="ml-1 opacity-75 hover:opacity-100 cursor-pointer"
        >
          ×
        </button>
      )}
    </div>
  );
}