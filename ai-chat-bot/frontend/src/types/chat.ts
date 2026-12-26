// Phase 10 Types — Locked against frozen Phase 10 FastAPI backend contract

export type MessageSenderRole = 'user' | 'assistant';

export type ChatResponseMode =
  | 'multi_agent_rag'
  | 'pgvector_rag'
  | 'gemini_flash'
  | (string & {});

// Backend POST /api/chat scope enum
export type ProfileScopeFilter =
  | 'all'
  | 'projects'
  | 'skills'
  | 'education'
  | 'overview';

// Backend POST /api/chat detail_level enum
export type ChatDetailLevel = 'concise' | 'detailed';

export type KnownApiErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'CSRF_ORIGIN_REJECTED'
  | 'VALIDATION_ERROR'
  | 'CONVERSATION_NOT_FOUND'
  | 'RATE_LIMIT_EXCEEDED'
  | 'AI_RATE_LIMITED'
  | 'AI_UNAVAILABLE'
  | 'AI_TIMEOUT'
  | 'AI_PROVIDER_ERROR'
  | 'AI_EMPTY_RESPONSE'
  | 'AI_CONFIG_MISSING'
  | 'BAD_GATEWAY'
  | 'INTERNAL_SERVER_ERROR'
  | 'NOT_FOUND'
  | 'METHOD_NOT_ALLOWED'
  | 'NETWORK_ERROR'
  | 'INVALID_RESPONSE'
  | 'HTTP_ERROR';

export interface AuthUser {
  id: number;
  email: string;
  full_name: string;
  created_at?: string;
  updated_at?: string;
}

export interface AuthSessionResponse {
  authenticated: boolean;
  user: AuthUser;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  full_name: string;
  password: string;
}

export interface LogoutResponse {
  authenticated: boolean;
  detail?: string;
  message?: string;
}

export interface SourceCitation {
  id: number;
  source_key: string;
  title: string;
  section: string;
}

export type UiDirectiveComponentType =
  | 'accordion'
  | 'card'
  | 'data_table'
  | 'progress_bar'
  | 'stepper';

export interface UiDirectiveStep {
  label: string;
  description?: string | null;
  status?: 'completed' | 'current' | 'upcoming' | (string & {}) | null;
}

export interface UiDirectiveSection {
  title: string;
  content: string;
}

export interface UiDirectiveMetric {
  label: string;
  value: number;
  caption?: string | null;
}

export interface UiDirectiveBlock {
  component: UiDirectiveComponentType | (string & {});
  title?: string | null;
  subtitle?: string | null;
  badge?: string | null;
  items?: string[] | null;
  columns?: string[] | null;
  rows?: Array<Array<string | number | null>> | null;
  steps?: UiDirectiveStep[] | null;
  sections?: UiDirectiveSection[] | null;
  metrics?: UiDirectiveMetric[] | null;
}

export interface UiRenderDirective {
  should_render: boolean;
  summary_title?: string | null;
  blocks?: UiDirectiveBlock[] | null;
}

export interface TokenUsage {
  prompt_tokens: number;
  candidates_tokens: number;
  total_tokens: number;
}

export interface MessageResponseMetadata {
  mode?: ChatResponseMode | null;
  sources?: SourceCitation[];
  hero_type?: string | null;
  hero_data?: Record<string, unknown> | null;
  cached?: boolean;
  finish_reason?: string | null;
  ui_render_directive?: UiRenderDirective | null;
}

// Structured JSON request body for POST /api/chat (no prompt prefix mutation)
export interface ChatRequestPayload {
  message: string;
  conversation_id?: number | null;
  scope?: ProfileScopeFilter | null;
  detail_level?: ChatDetailLevel | null;
}

export interface ChatResponsePayload {
  conversation_id: number;
  message_id: number;
  reply: string;
  role: 'assistant';
  mode: ChatResponseMode;
  model: string | null;
  sources: SourceCitation[];
  hero_type: string | null;
  hero_data: Record<string, unknown> | null;
  cached: boolean;
  ui_render_directive: UiRenderDirective | null;
  token_usage?: TokenUsage | null;
  finish_reason?: string | null;
}

export interface HealthCheckResponse {
  status: 'ok' | 'degraded' | (string & {});
  service: string;
  environment: string;
  database?: 'reachable' | 'unreachable' | (string & {});
  phase: number;
}

export interface ConversationSummary {
  id: number;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface CreateConversationPayload {
  title?: string;
}

export interface RenameConversationPayload {
  title: string;
}

export interface DeleteConversationResponse {
  deleted: boolean;
  conversation_id: number;
}

export interface PersistedMessageItem {
  id: number;
  conversation_id: number;
  role: MessageSenderRole;
  content: string;
  mode?: ChatResponseMode | null;
  model: string | null;
  created_at: string;
  response_metadata?: MessageResponseMetadata | null;
}

export interface ConversationDetail extends ConversationSummary {
  messages: PersistedMessageItem[];
}

export interface ApiErrorDetail {
  code: KnownApiErrorCode | string;
  message: string;
}

export interface ApiErrorResponse {
  error: ApiErrorDetail;
}

export interface ChatMessageItem {
  id: string;
  conversationId?: number;
  role: MessageSenderRole;
  text: string;
  createdAt: string;
  mode?: ChatResponseMode;
  model?: string | null;
  sources?: SourceCitation[];
  cached?: boolean;
  finishReason?: string | null;
  uiRenderDirective?: UiRenderDirective | null;
}
