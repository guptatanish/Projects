// Phase 9.6 Chat Service — Structured POST /api/chat (scope, detail_level, sources, ui_render_directive) & health check

import type {
  ChatDetailLevel,
  ChatRequestPayload,
  ChatResponsePayload,
  HealthCheckResponse,
  ProfileScopeFilter,
} from '../types/chat';
import { apiRequest, ChatApiError, DEFAULT_RATE_LIMIT_COOLDOWN_SECONDS } from './api';

export { ChatApiError, DEFAULT_RATE_LIMIT_COOLDOWN_SECONDS };

// Healthy only when status === "ok" AND database === "reachable"
export function isBackendHealthy(health: HealthCheckResponse | null | undefined): boolean {
  return Boolean(health && health.status === 'ok' && health.database === 'reachable');
}

export async function checkBackendHealth(
  signal?: AbortSignal
): Promise<HealthCheckResponse> {
  return apiRequest<HealthCheckResponse>('/health', {
    method: 'GET',
    noStore: true,
    signal,
    networkErrorMessage: 'Cannot reach the backend server. It may still be waking up.',
  });
}

export interface SendChatMessageOptions {
  conversationId?: number | null;
  scope?: ProfileScopeFilter | null;
  detailLevel?: ChatDetailLevel | null;
  signal?: AbortSignal;
}

// Sends clean text + structured scope/detail_level to POST /api/chat
export async function sendChatMessage(
  messageText: string,
  options: SendChatMessageOptions = {}
): Promise<ChatResponsePayload> {
  const trimmedMessage = messageText.trim();

  if (!trimmedMessage) {
    throw new ChatApiError(
      'VALIDATION_ERROR',
      'Message cannot be empty or whitespace only.',
      422,
      false
    );
  }

  if (trimmedMessage.length > 4000) {
    throw new ChatApiError(
      'VALIDATION_ERROR',
      'Message exceeds the 4,000 character limit.',
      422,
      false
    );
  }

  const validConversationId =
    typeof options.conversationId === 'number' &&
    Number.isInteger(options.conversationId) &&
    options.conversationId > 0
      ? options.conversationId
      : null;

  const requestBody: ChatRequestPayload = {
    message: trimmedMessage,
    conversation_id: validConversationId,
    scope: options.scope ?? null,
    detail_level: options.detailLevel ?? null,
  };

  const data = await apiRequest<Partial<ChatResponsePayload>>('/chat', {
    method: 'POST',
    body: requestBody,
    signal: options.signal,
    networkErrorMessage: 'Unable to connect to the backend chat service.',
  });

  if (
    typeof data?.reply !== 'string' ||
    typeof data?.conversation_id !== 'number' ||
    typeof data?.message_id !== 'number'
  ) {
    throw new ChatApiError(
      'INVALID_RESPONSE',
      'Backend returned an unexpected chat response format.',
      500,
      false
    );
  }

  return {
    conversation_id: data.conversation_id,
    message_id: data.message_id,
    reply: data.reply,
    role: 'assistant',
    mode: typeof data.mode === 'string' ? data.mode : 'multi_agent_rag',
    model: typeof data.model === 'string' ? data.model : data.model ?? null,
    sources: Array.isArray(data.sources) ? data.sources : [],
    hero_type: typeof data.hero_type === 'string' ? data.hero_type : null,
    hero_data:
      data.hero_data && typeof data.hero_data === 'object' ? data.hero_data : null,
    cached: Boolean(data.cached),
    ui_render_directive: data.ui_render_directive ?? null,
    token_usage: data.token_usage ?? null,
    finish_reason: typeof data.finish_reason === 'string' ? data.finish_reason : null,
  };
}