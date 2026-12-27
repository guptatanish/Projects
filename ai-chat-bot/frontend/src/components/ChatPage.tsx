// Phase 10 Main Chat Workspace — Modular orchestrator with clean structured chat payloads,
// thread-switch AbortController guard, timed 429 cooldown, and Option A cookie session handling.

import { useCallback, useEffect, useRef, useState } from 'react';
import { getCurrentUser, logoutUser } from '../services/auth.service';
import {
  ChatApiError,
  checkBackendHealth,
  DEFAULT_RATE_LIMIT_COOLDOWN_SECONDS,
  isBackendHealthy,
  sendChatMessage,
} from '../services/chat.service';
import {
  createConversation,
  deleteConversation,
  formatMessageTimestamp,
  getConversationDetail,
  listConversations,
  mapPersistedMessageToItem,
  renameConversation,
} from '../services/conversation.service';
import type {
  AuthUser,
  ChatDetailLevel,
  ChatMessageItem,
  ConversationSummary,
  ProfileScopeFilter,
} from '../types/chat';
import { AuthView } from './AuthView';
import { ChatAlertBanner, type BannerAlertState } from './ChatAlertBanner';
import { ChatEmptyState, ChatLoadingSkeleton } from './ChatEmptyState';
import { ChatHeader, type BackendStatus } from './ChatHeader';
import { ConversationSidebar } from './ConversationSidebar';
import { MessageInput, type ComposerPreferences } from './MessageInput';
import { MessageList } from './MessageList';
import { Toast, type ToastState, type ToastTone } from './Toast';

export interface QueuedChatPrompt {
  id: number;
  text: string;
  scope?: ProfileScopeFilter;
}

interface ChatPageProps {
  queuedPrompt?: QueuedChatPrompt | null;
  onConsumeQueuedPrompt?: () => void;
}

const STARTER_PROMPTS: { label: string; scope?: ProfileScopeFilter }[] = [
  {
    label: 'Walk me through the IAM AI Assistant multi-agent backend architecture',
    scope: 'projects',
  },
  {
    label: 'Summarize Tanish’s core tech stack, projects, and engineering practices',
    scope: 'skills',
  },
  {
    label: 'Share education background and key technical milestones',
    scope: 'education',
  },
];

const DEFAULT_PREFERENCES: ComposerPreferences = {
  scope: 'all',
  detailLevel: 'detailed',
};

function formatCurrentTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isRateLimitError(code: string, status?: number): boolean {
  return (
    code === 'AI_RATE_LIMITED' ||
    code === 'RATE_LIMIT_EXCEEDED' ||
    status === 429
  );
}

export function ChatPage({
  queuedPrompt = null,
  onConsumeQueuedPrompt,
}: ChatPageProps = {}) {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState<boolean>(true);
  const [authBannerError, setAuthBannerError] = useState<string | null>(null);

  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [inputText, setInputText] = useState<string>('');
  const [preferences, setPreferences] = useState<ComposerPreferences>(DEFAULT_PREFERENCES);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);
  const [isLoadingList, setIsLoadingList] = useState<boolean>(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [renamingId, setRenamingId] = useState<number | null>(null);
  const [rateLimitSecondsLeft, setRateLimitSecondsLeft] = useState<number>(0);
  const [bannerAlert, setBannerAlert] = useState<BannerAlertState | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [backendStatus, setBackendStatus] = useState<BackendStatus>('checking');

  const chatAbortRef = useRef<AbortController | null>(null);
  const threadAbortRef = useRef<AbortController | null>(null);
  const threadRequestSeqRef = useRef<number>(0);
  const toastTimerRef = useRef<number | null>(null);

  const isRateLimited = rateLimitSecondsLeft > 0;

  // Apply prompts handed off from Overview / Enterprise UI pages into the composer
  useEffect(() => {
    if (!queuedPrompt) return;
    setInputText(queuedPrompt.text);
    if (queuedPrompt.scope) {
      setPreferences((prev) => ({ ...prev, scope: queuedPrompt.scope! }));
    }
    onConsumeQueuedPrompt?.();
  }, [queuedPrompt, onConsumeQueuedPrompt]);

  const showToast = useCallback((message: string, tone: ToastTone = 'success') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    const nextId = Date.now();
    setToast({ id: nextId, message, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === nextId ? null : prev));
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      chatAbortRef.current?.abort();
      threadAbortRef.current?.abort();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Live 1-second countdown for 429 Retry-After lockout
  useEffect(() => {
    if (rateLimitSecondsLeft <= 0) return;

    const timer = window.setInterval(() => {
      setRateLimitSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [rateLimitSecondsLeft]);

  const handleUnauthorizedSession = useCallback((reason?: string) => {
    chatAbortRef.current?.abort();
    chatAbortRef.current = null;
    threadAbortRef.current?.abort();
    threadAbortRef.current = null;
    setIsLoading(false);
    setIsLoadingMessages(false);
    setCurrentUser(null);
    setConversations([]);
    setActiveConversationId(null);
    setMessages([]);
    setBannerAlert(null);
    setAuthBannerError(reason || 'Session expired. Please sign in again.');
  }, []);

  const runHealthCheck = useCallback(async () => {
    setBackendStatus('checking');
    try {
      const health = await checkBackendHealth();
      setBackendStatus(isBackendHealthy(health) ? 'online' : 'degraded');
    } catch {
      setBackendStatus('offline');
    }
  }, []);

  const refreshConversationList = useCallback(async () => {
    const items = await listConversations(50);
    setConversations(items);
    return items;
  }, []);

  // Guarded with AbortController + monotonic request counter to prevent fast-switch overwrites
  const loadConversationThread = useCallback(
    async (conversationId: number) => {
      threadAbortRef.current?.abort();
      const controller = new AbortController();
      threadAbortRef.current = controller;
      const reqSeq = ++threadRequestSeqRef.current;

      setIsLoadingMessages(true);
      setBannerAlert(null);

      try {
        const detail = await getConversationDetail(conversationId, controller.signal);
        if (reqSeq !== threadRequestSeqRef.current) return;

        setActiveConversationId(detail.id);
        setMessages(detail.messages.map(mapPersistedMessageToItem));
        setBackendStatus('online');
      } catch (error: unknown) {
        if ((error as Error)?.name === 'AbortError' || reqSeq !== threadRequestSeqRef.current) {
          return;
        }
        if (error instanceof ChatApiError) {
          if (error.code === 'NETWORK_ERROR') {
            setBackendStatus('offline');
          }
          if (error.code === 'UNAUTHORIZED' || error.status === 401) {
            handleUnauthorizedSession(error.message);
            return;
          }
          setBannerAlert({
            code: error.code,
            message: error.message,
            severity: 'error',
            requestId: error.requestId,
          });
        } else {
          setBannerAlert({
            code: 'UNEXPECTED_ERROR',
            message: 'Could not load conversation messages.',
            severity: 'error',
          });
        }
      } finally {
        if (reqSeq === threadRequestSeqRef.current) {
          setIsLoadingMessages(false);
        }
      }
    },
    [handleUnauthorizedSession]
  );

  // Initial boot: check health + active HttpOnly session cookie via GET /api/auth/me
  useEffect(() => {
    void runHealthCheck();

    let cancelled = false;
    (async () => {
      setIsCheckingAuth(true);
      try {
        const user = await getCurrentUser();
        if (cancelled) return;
        setCurrentUser(user);

        if (user) {
          setIsLoadingList(true);
          try {
            const list = await listConversations(50);
            if (cancelled) return;
            setConversations(list);

            if (list.length > 0) {
              await loadConversationThread(list[0].id);
            }
          } finally {
            if (!cancelled) {
              setIsLoadingList(false);
            }
          }
        }
      } catch (error: unknown) {
        if (cancelled) return;
        if (error instanceof ChatApiError && error.code === 'NETWORK_ERROR') {
          setBackendStatus('offline');
        }
      } finally {
        if (!cancelled) {
          setIsCheckingAuth(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [runHealthCheck, loadConversationThread]);

  const handleAuthSuccess = useCallback(
    async (user: AuthUser, mode: 'login' | 'register') => {
      setCurrentUser(user);
      setAuthBannerError(null);
      setBannerAlert(null);
      setBackendStatus('online');
      showToast(
        mode === 'login'
          ? `Signed in as ${user.full_name || user.email}`
          : `Account created for ${user.full_name || user.email}`,
        'success'
      );

      setIsLoadingList(true);
      try {
        const list = await listConversations(50);
        setConversations(list);
        if (list.length > 0) {
          await loadConversationThread(list[0].id);
        } else {
          setActiveConversationId(null);
          setMessages([]);
        }
      } finally {
        setIsLoadingList(false);
      }
    },
    [loadConversationThread, showToast]
  );

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch {
      // Clear local session state even if network call fails
    }
    handleUnauthorizedSession('You have been signed out.');
    showToast('Signed out', 'info');
  };

  const handleStop = useCallback(() => {
    if (!chatAbortRef.current) return;
    chatAbortRef.current.abort();
    chatAbortRef.current = null;
    setIsLoading(false);
    showToast('Generation stopped', 'info');

    if (activeConversationId !== null) {
      void loadConversationThread(activeConversationId);
    }
  }, [activeConversationId, loadConversationThread, showToast]);

  const handleNewChat = () => {
    chatAbortRef.current?.abort();
    chatAbortRef.current = null;
    threadAbortRef.current?.abort();
    threadAbortRef.current = null;
    setIsLoading(false);
    setIsLoadingMessages(false);
    setActiveConversationId(null);
    setMessages([]);
    setInputText('');
    setBannerAlert(null);
    setMobileDrawerOpen(false);
  };

  const handleCreateExplicitConversation = async () => {
    chatAbortRef.current?.abort();
    chatAbortRef.current = null;
    setIsLoading(false);
    setBannerAlert(null);

    try {
      const created = await createConversation('New Chat');
      await refreshConversationList();
      setActiveConversationId(created.id);
      setMessages([]);
      setBackendStatus('online');
      showToast('Created new conversation thread', 'success');
    } catch (error: unknown) {
      if (error instanceof ChatApiError) {
        if (error.code === 'UNAUTHORIZED' || error.status === 401) {
          handleUnauthorizedSession(error.message);
          return;
        }
        setBannerAlert({
          code: error.code,
          message: error.message,
          severity: 'error',
          requestId: error.requestId,
        });
      }
    }
  };

  const handleSelectConversation = (conversationId: number) => {
    setMobileDrawerOpen(false);
    if (conversationId === activeConversationId && messages.length > 0 && !isLoadingMessages) {
      return;
    }
    chatAbortRef.current?.abort();
    chatAbortRef.current = null;
    setIsLoading(false);
    void loadConversationThread(conversationId);
  };

  const handleRenameConversation = async (conversationId: number, nextTitle: string) => {
    if (renamingId !== null) return;
    setRenamingId(conversationId);
    setBannerAlert(null);

    try {
      await renameConversation(conversationId, nextTitle);
      await refreshConversationList();
      showToast('Conversation renamed', 'success');
    } catch (error: unknown) {
      if (error instanceof ChatApiError) {
        if (error.code === 'UNAUTHORIZED' || error.status === 401) {
          handleUnauthorizedSession(error.message);
          return;
        }
        setBannerAlert({
          code: error.code,
          message: error.message,
          severity: 'error',
          requestId: error.requestId,
        });
        showToast(error.message, 'error');
      }
    } finally {
      setRenamingId(null);
    }
  };

  const handleDeleteConversation = async (conversationId: number) => {
    if (deletingId !== null) return;
    setDeletingId(conversationId);
    setBannerAlert(null);

    try {
      await deleteConversation(conversationId);
      const updatedList = await refreshConversationList();
      showToast('Conversation deleted', 'success');

      if (activeConversationId === conversationId) {
        if (updatedList.length > 0) {
          await loadConversationThread(updatedList[0].id);
        } else {
          setActiveConversationId(null);
          setMessages([]);
        }
      }
    } catch (error: unknown) {
      if (error instanceof ChatApiError) {
        if (error.code === 'NETWORK_ERROR') {
          setBackendStatus('offline');
        }
        if (error.code === 'UNAUTHORIZED' || error.status === 401) {
          handleUnauthorizedSession(error.message);
          return;
        }
        setBannerAlert({
          code: error.code,
          message: error.message,
          severity: 'error',
          requestId: error.requestId,
        });
        showToast(error.message, 'error');
      } else {
        setBannerAlert({
          code: 'UNEXPECTED_ERROR',
          message: 'Failed to delete conversation.',
          severity: 'error',
        });
      }
    } finally {
      setDeletingId(null);
    }
  };

  // Sends clean text + structured scope/detail_level to POST /api/chat (no prompt prefix mutation)
  const handleSend = async (options?: {
    promptOverride?: string;
    targetConversationId?: number | null;
    scopeOverride?: ProfileScopeFilter;
    detailLevelOverride?: ChatDetailLevel;
    isRetry?: boolean;
  }) => {
    const rawTextToSend = (options?.promptOverride ?? inputText).trim();
    if (!rawTextToSend || isLoading || isRateLimited) return;

    const conversationIdToUse =
      options?.targetConversationId !== undefined
        ? options.targetConversationId
        : activeConversationId;
    const scopeToUse = options?.scopeOverride ?? preferences.scope;
    const detailLevelToUse = options?.detailLevelOverride ?? preferences.detailLevel;

    setBannerAlert(null);

    if (!options?.isRetry) {
      const userMessage: ChatMessageItem = {
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        conversationId: conversationIdToUse ?? undefined,
        role: 'user',
        text: rawTextToSend,
        createdAt: formatCurrentTime(),
      };
      setMessages((prev) => [...prev, userMessage]);

      if (options?.promptOverride === undefined) {
        setInputText('');
      }
    }

    setIsLoading(true);

    const controller = new AbortController();
    chatAbortRef.current = controller;

    try {
      const response = await sendChatMessage(rawTextToSend, {
        conversationId: conversationIdToUse ?? undefined,
        scope: scopeToUse,
        detailLevel: detailLevelToUse,
        signal: controller.signal,
      });

      setBackendStatus('online');
      setActiveConversationId(response.conversation_id);

      const assistantMessage: ChatMessageItem = {
        id: `msg-${response.message_id}`,
        conversationId: response.conversation_id,
        role: 'assistant',
        text: response.reply,
        createdAt: formatCurrentTime(),
        mode: response.mode,
        model: response.model,
        sources: response.sources,
        cached: response.cached,
        finishReason: response.finish_reason ?? null,
        uiRenderDirective: response.ui_render_directive ?? null,
      };

      setMessages((prev) => [...prev, assistantMessage]);

      try {
        await refreshConversationList();
      } catch {
        // Non-fatal if sidebar refresh briefly misses
      }
    } catch (error: unknown) {
      if ((error as Error)?.name === 'AbortError') {
        return;
      }

      if (error instanceof ChatApiError) {
        if (error.code === 'NETWORK_ERROR') {
          setBackendStatus('offline');
        }

        if (error.code === 'UNAUTHORIZED' || error.status === 401) {
          handleUnauthorizedSession(error.message);
          return;
        }

        if (isRateLimitError(error.code, error.status)) {
          const cooldown = error.retryAfterSeconds ?? DEFAULT_RATE_LIMIT_COOLDOWN_SECONDS;
          setRateLimitSecondsLeft(cooldown);
          setBannerAlert({
            code: error.code || 'AI_RATE_LIMITED',
            message: error.message,
            severity: 'rate-limit',
            requestId: error.requestId,
          });
          showToast(`Rate limit reached. Try again in ${cooldown}s.`, 'warning');
          return;
        }

        setBannerAlert({
          code: error.code,
          message: error.message,
          severity: 'error',
          requestId: error.requestId,
          retryPrompt: error.retryable ? rawTextToSend : undefined,
          retryConversationId: error.retryable ? conversationIdToUse : null,
          retryScope: error.retryable ? scopeToUse : undefined,
          retryDetailLevel: error.retryable ? detailLevelToUse : undefined,
        });
        showToast(error.message, 'error');
      } else {
        setBannerAlert({
          code: 'UNEXPECTED_ERROR',
          message: 'Something unexpected happened while sending your message.',
          severity: 'error',
        });
      }
    } finally {
      chatAbortRef.current = null;
      setIsLoading(false);
    }
  };

  const activeConversation = conversations.find((c) => c.id === activeConversationId);
  const isEmptyChat = messages.length === 0 && !isLoading && !isLoadingMessages;

  if (isCheckingAuth || !currentUser) {
    return (
      <AuthView
        isCheckingAuth={isCheckingAuth}
        backendStatus={backendStatus}
        initialError={authBannerError}
        onRetryHealth={() => void runHealthCheck()}
        onAuthSuccess={handleAuthSuccess}
      />
    );
  }

  const composer = (
    <MessageInput
      value={inputText}
      onChange={setInputText}
      onSend={(promptOverride, scopeOverride) =>
        void handleSend({ promptOverride, scopeOverride })
      }
      onStop={handleStop}
      preferences={preferences}
      onChangePreferences={setPreferences}
      isLoading={isLoading}
      isRateLimited={isRateLimited}
      rateLimitSecondsLeft={rateLimitSecondsLeft}
      isEmptyState={isEmptyChat}
      starterPrompts={STARTER_PROMPTS}
    />
  );

  return (
    <div className="h-full w-full flex bg-slate-950 text-slate-100 overflow-hidden relative">
      {sidebarOpen && (
        <div className="hidden md:block h-full">
          <ConversationSidebar
            conversations={conversations}
            activeConversationId={activeConversationId}
            isLoadingList={isLoadingList}
            deletingId={deletingId}
            renamingId={renamingId}
            onSelectConversation={handleSelectConversation}
            onNewChat={handleNewChat}
            onRenameConversation={handleRenameConversation}
            onDeleteConversation={(id) => void handleDeleteConversation(id)}
            onCollapse={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {mobileDrawerOpen && (
        <ConversationSidebar
          conversations={conversations}
          activeConversationId={activeConversationId}
          isLoadingList={isLoadingList}
          deletingId={deletingId}
          renamingId={renamingId}
          isMobileDrawer
          onSelectConversation={handleSelectConversation}
          onNewChat={handleNewChat}
          onRenameConversation={handleRenameConversation}
          onDeleteConversation={(id) => void handleDeleteConversation(id)}
          onCollapse={() => setMobileDrawerOpen(false)}
        />
      )}

      <main className="flex-1 flex flex-col min-w-0 h-full bg-slate-950">
        <ChatHeader
          title={activeConversation?.title || 'Portfolio & Knowledge Assistant'}
          backendStatus={backendStatus}
          userDisplayName={currentUser.full_name || currentUser.email}
          sidebarOpen={sidebarOpen}
          onOpenMobileDrawer={() => setMobileDrawerOpen(true)}
          onOpenSidebar={() => setSidebarOpen(true)}
          onNewThread={() => void handleCreateExplicitConversation()}
          onCheckHealth={() => void runHealthCheck()}
          onLogout={() => void handleLogout()}
        />

        <ChatAlertBanner
          alert={bannerAlert}
          rateLimitSecondsLeft={rateLimitSecondsLeft}
          onRetry={
            bannerAlert?.retryPrompt
              ? () =>
                  void handleSend({
                    promptOverride: bannerAlert.retryPrompt,
                    targetConversationId: bannerAlert.retryConversationId,
                    scopeOverride: bannerAlert.retryScope,
                    detailLevelOverride: bannerAlert.retryDetailLevel,
                    isRetry: true,
                  })
              : undefined
          }
          onDismiss={() => setBannerAlert(null)}
        />

        {isLoadingMessages ? (
          <ChatLoadingSkeleton />
        ) : isEmptyChat ? (
          <ChatEmptyState composer={composer} />
        ) : (
          <>
            <MessageList
              messages={messages}
              isLoading={isLoading}
              onCopySuccess={(label) => showToast(label, 'success')}
            />

            <div className="shrink-0 border-t border-slate-800 bg-slate-950 px-4 pt-3 pb-2">
              {composer}
              <p className="mt-1.5 text-center text-[11px] text-slate-500">
                Responses are grounded in Tanish Gupta&apos;s portfolio knowledge base.
              </p>
            </div>
          </>
        )}

        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </main>
    </div>
  );
}

export { formatMessageTimestamp };
