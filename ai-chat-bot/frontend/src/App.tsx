// Portfolio Shell — Persistent TopNavBar + History API view switching (/, /chat, /enterprise-ui) + Dark/Light Theme

import { useCallback, useEffect, useState } from 'react';
import { ChatPage, type QueuedChatPrompt } from './components/ChatPage';
import { EnterpriseUiShowcase } from './components/EnterpriseUiShowcase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PortfolioOverview } from './components/PortfolioOverview';
import { TopNavBar, type AppTheme, type AppView } from './components/TopNavBar';
import { checkBackendHealth } from './services/chat.service';
import type { ProfileScopeFilter } from './types/chat';

const THEME_STORAGE_KEY = 'portfolio-theme';

function resolveInitialTheme(): AppTheme {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Fallback to dark mode if storage is unavailable
  }
  return 'dark';
}

function resolveViewFromPath(pathname: string): AppView {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  if (normalized === '/chat') return 'chat';
  if (normalized === '/enterprise-ui') return 'enterprise-ui';
  return 'overview';
}

function getPathForView(view: AppView): string {
  if (view === 'chat') return '/chat';
  if (view === 'enterprise-ui') return '/enterprise-ui';
  return '/';
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>(() =>
    resolveViewFromPath(window.location.pathname)
  );
  const [theme, setTheme] = useState<AppTheme>(resolveInitialTheme);
  const [queuedPrompt, setQueuedPrompt] = useState<QueuedChatPrompt | null>(null);

  // Sync theme class on <html> and persist preference
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('light', theme === 'light');
    root.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Non-fatal in restricted storage contexts
    }
  }, [theme]);

  // Silent warm-up ping on mount to wake Render + Neon while visitor reads the Overview page
  useEffect(() => {
    const controller = new AbortController();
    void checkBackendHealth(controller.signal).catch(() => {
      // Errors are surfaced inside ChatPage / AuthView when the user opens chat
    });
    return () => controller.abort();
  }, []);

  // Sync view when user clicks browser Back / Forward
  useEffect(() => {
    const handlePopState = () => {
      setActiveView(resolveViewFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleSelectView = useCallback((view: AppView) => {
    setActiveView(view);
    const nextPath = getPathForView(view);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
  }, []);

  const handleAskAssistant = useCallback(
    (text: string, scope?: ProfileScopeFilter) => {
      setQueuedPrompt({ id: Date.now(), text, scope });
      handleSelectView('chat');
    },
    [handleSelectView]
  );

  const handleConsumeQueuedPrompt = useCallback(() => {
    setQueuedPrompt(null);
  }, []);

  return (
    <ErrorBoundary>
      <div className="h-screen w-full flex flex-col overflow-hidden bg-slate-950 text-slate-100 transition-colors duration-200">
        <TopNavBar
          activeView={activeView}
          onSelectView={handleSelectView}
          theme={theme}
          onToggleTheme={handleToggleTheme}
        />
        <div className="flex-1 min-h-0 overflow-hidden">
          {activeView === 'overview' && (
            <PortfolioOverview
              onNavigate={handleSelectView}
              onAskAssistant={handleAskAssistant}
            />
          )}
          {activeView === 'chat' && (
            <ChatPage
              queuedPrompt={queuedPrompt}
              onConsumeQueuedPrompt={handleConsumeQueuedPrompt}
            />
          )}
          {activeView === 'enterprise-ui' && (
            <EnterpriseUiShowcase
              onNavigate={handleSelectView}
              onAskAssistant={handleAskAssistant}
            />
          )}
        </div>
      </div>
    </ErrorBoundary>
  );
}
