// Phase 10 Root Component — ErrorBoundary + silent backend health warm-up + ChatPage

import { useEffect } from 'react';
import { ChatPage } from './components/ChatPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { checkBackendHealth } from './services/chat.service';

export default function App() {
  useEffect(() => {
    const controller = new AbortController();
    // Silent warm-up ping to wake Render + Neon while the user reads the welcome/auth screen
    void checkBackendHealth(controller.signal).catch(() => {
      // Ignored; ChatPage and AuthView surface status/cold-start states
    });
    return () => controller.abort();
  }, []);

  return (
    <ErrorBoundary>
      <ChatPage />
    </ErrorBoundary>
  );
}