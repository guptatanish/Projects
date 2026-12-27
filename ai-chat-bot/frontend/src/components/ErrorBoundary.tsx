import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
  compact?: boolean;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
  };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('[ErrorBoundary]', error, errorInfo);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  public render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const {
      fallbackTitle = 'Something went wrong rendering this section.',
      fallbackMessage = 'Try reloading this block or refreshing the page.',
      compact = false,
    } = this.props;

    if (compact) {
      return (
        <div
          role="alert"
          className="mt-2 flex items-center justify-between gap-3 rounded-lg border border-amber-500/30 bg-amber-500/15 px-3 py-2 text-xs text-amber-200"
        >
          <span>{fallbackTitle}</span>
          <button
            type="button"
            onClick={this.handleReset}
            className="shrink-0 font-medium underline hover:no-underline cursor-pointer"
          >
            Retry
          </button>
        </div>
      );
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 p-4">
        <div
          role="alert"
          className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl"
        >
          <h2 className="text-base font-semibold text-white">{fallbackTitle}</h2>
          <p className="mt-1.5 text-sm text-slate-300">{fallbackMessage}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 inline-flex items-center rounded-lg bg-indigo-500 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-400 cursor-pointer"
          >
            Reload Application
          </button>
        </div>
      </div>
    );
  }
}
