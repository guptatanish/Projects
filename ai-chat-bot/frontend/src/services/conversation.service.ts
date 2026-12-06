// Phase 9.6 Conversation Service — Relative `/api`, ownership enforcement, and response_metadata hydration

import type {
  ChatMessageItem,
  ConversationDetail,
  ConversationSummary,
  CreateConversationPayload,
  DeleteConversationResponse,
  PersistedMessageItem,
  RenameConversationPayload,
} from '../types/chat';
import { apiRequest, ChatApiError } from './api';

export function formatMessageTimestamp(isoString?: string): string {
  if (!isoString) {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Hydrates persisted message + response_metadata (mode, sources, cached, ui_render_directive)
export function mapPersistedMessageToItem(msg: PersistedMessageItem): ChatMessageItem {
  const meta = msg.response_metadata ?? null;
  const resolvedMode = meta?.mode ?? msg.mode ?? undefined;
  const resolvedSources = Array.isArray(meta?.sources) ? meta.sources : [];

  return {
    id: `msg-${msg.id}`,
    conversationId: msg.conversation_id,
    role: msg.role,
    text: msg.content,
    createdAt: formatMessageTimestamp(msg.created_at),
    mode: resolvedMode ?? undefined,
    model: msg.model ?? null,
    sources: resolvedSources,
    cached: Boolean(meta?.cached),
    finishReason: meta?.finish_reason ?? null,
    uiRenderDirective: meta?.ui_render_directive ?? null,
    rating: null,
  };
}

export async function listConversations(
  limit = 50,
  signal?: AbortSignal
): Promise<ConversationSummary[]> {
  const data = await apiRequest<ConversationSummary[]>(`/conversations?limit=${limit}`, {
    method: 'GET',
    signal,
    networkErrorMessage: 'Unable to load saved conversations from the backend.',
  });
  return Array.isArray(data) ? data : [];
}

export async function createConversation(
  title?: string,
  signal?: AbortSignal
): Promise<ConversationSummary> {
  const payload: CreateConversationPayload = title?.trim() ? { title: title.trim() } : {};
  return apiRequest<ConversationSummary>('/conversations', {
    method: 'POST',
    body: payload,
    signal,
    networkErrorMessage: 'Unable to create a new conversation.',
  });
}

export async function getConversationDetail(
  conversationId: number,
  signal?: AbortSignal
): Promise<ConversationDetail> {
  return apiRequest<ConversationDetail>(`/conversations/${conversationId}`, {
    method: 'GET',
    signal,
    networkErrorMessage: 'Unable to load conversation messages from the backend.',
  });
}

export async function renameConversation(
  conversationId: number,
  title: string,
  signal?: AbortSignal
): Promise<ConversationSummary> {
  const trimmed = title.trim();
  if (!trimmed) {
    throw new ChatApiError(
      'VALIDATION_ERROR',
      'Conversation title cannot be empty.',
      422,
      false
    );
  }
  const payload: RenameConversationPayload = { title: trimmed };
  return apiRequest<ConversationSummary>(`/conversations/${conversationId}`, {
    method: 'PATCH',
    body: payload,
    signal,
    networkErrorMessage: 'Unable to rename conversation on the backend.',
  });
}

export async function deleteConversation(
  conversationId: number,
  signal?: AbortSignal
): Promise<DeleteConversationResponse> {
  return apiRequest<DeleteConversationResponse>(`/conversations/${conversationId}`, {
    method: 'DELETE',
    signal,
    networkErrorMessage: 'Unable to delete conversation on the backend.',
  });
}