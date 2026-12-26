// Phase 10 Shared API Client — Relative `/api` base, credentials: 'include', no-store auth support & unified error handling

import type { ApiErrorResponse } from '../types/chat';

const rawEnvBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();

// Empty string or unset defaults to same-origin `/api` (Vite proxy in dev, Vercel rewrite in prod)
export const API_BASE_URL = rawEnvBase ? rawEnvBase.replace(/\/+$/, '') : '/api';

// Default client-side cooldown when backend returns 429 without Retry-After header
export const DEFAULT_RATE_LIMIT_COOLDOWN_SECONDS = 60;

const RETRYABLE_ERROR_CODES = new Set<string>([
  'AI_UNAVAILABLE',
  'AI_TIMEOUT',
  'NETWORK_ERROR',
  'BAD_GATEWAY',
]);

if (
  typeof window !== 'undefined' &&
  API_BASE_URL.startsWith('http://') &&
  !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(API_BASE_URL)
) {
  console.warn(
    '[api] Insecure non-loopback HTTP API_BASE_URL detected. Use HTTPS or same-origin /api in production.'
  );
}

export class ChatApiError extends Error {
  public readonly code: string;
  public readonly status: number;
  public readonly retryable: boolean;
  public readonly retryAfterSeconds?: number;
  public readonly requestId?: string;

  constructor(
    code: string,
    message: string,
    status = 0,
    retryable?: boolean,
    retryAfterSeconds?: number,
    requestId?: string
  ) {
    super(message);
    this.name = 'ChatApiError';
    this.code = code;
    this.status = status;
    this.retryable = retryable ?? RETRYABLE_ERROR_CODES.has(code);
    this.retryAfterSeconds = retryAfterSeconds;
    this.requestId = requestId;
  }
}

export function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as { error?: unknown };
  if (typeof candidate.error !== 'object' || candidate.error === null) return false;
  const err = candidate.error as { code?: unknown; message?: unknown };
  return typeof err.code === 'string' && typeof err.message === 'string';
}

function parseRetryAfterSeconds(response: Response): number {
  const header = response.headers.get('Retry-After');
  if (header) {
    const parsed = Number.parseInt(header, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return DEFAULT_RATE_LIMIT_COOLDOWN_SECONDS;
}

export function buildHttpApiError(response: Response, parsedBody: unknown): ChatApiError {
  const requestId = response.headers.get('X-Request-ID')?.trim() || undefined;

  if (isApiErrorResponse(parsedBody)) {
    const { code, message } = parsedBody.error;

    if (code === 'UNAUTHORIZED' || response.status === 401) {
      return new ChatApiError(
        code || 'UNAUTHORIZED',
        message || 'Authentication required. Please sign in again.',
        response.status,
        false,
        undefined,
        requestId
      );
    }

    if (code === 'FORBIDDEN' || response.status === 403) {
      return new ChatApiError(
        code || 'FORBIDDEN',
        message || 'You do not have permission to access this resource.',
        response.status,
        false,
        undefined,
        requestId
      );
    }

    if (
      code === 'AI_RATE_LIMITED' ||
      code === 'RATE_LIMIT_EXCEEDED' ||
      response.status === 429
    ) {
      return new ChatApiError(
        code || 'RATE_LIMIT_EXCEEDED',
        message || 'Rate limit reached. Please wait before trying again.',
        response.status,
        false,
        parseRetryAfterSeconds(response),
        requestId
      );
    }

    return new ChatApiError(code, message, response.status, undefined, undefined, requestId);
  }

  switch (response.status) {
    case 401:
      return new ChatApiError(
        'UNAUTHORIZED',
        'Authentication required. Please sign in to continue.',
        401,
        false,
        undefined,
        requestId
      );
    case 403:
      return new ChatApiError(
        'FORBIDDEN',
        'You do not have permission to access this conversation.',
        403,
        false,
        undefined,
        requestId
      );
    case 404:
      return new ChatApiError(
        'NOT_FOUND',
        'Requested resource was not found on the server.',
        404,
        false,
        undefined,
        requestId
      );
    case 422:
      return new ChatApiError(
        'VALIDATION_ERROR',
        'Please check your input and try again.',
        422,
        false,
        undefined,
        requestId
      );
    case 429:
      return new ChatApiError(
        'RATE_LIMIT_EXCEEDED',
        'Rate limit reached. Please wait before sending another request.',
        429,
        false,
        parseRetryAfterSeconds(response),
        requestId
      );
    case 502:
      return new ChatApiError(
        'BAD_GATEWAY',
        'The upstream server is waking up or temporarily unreachable. Please retry.',
        502,
        true,
        undefined,
        requestId
      );
    case 503:
      return new ChatApiError(
        'AI_UNAVAILABLE',
        'The AI service is temporarily unavailable. You can retry your request.',
        503,
        true,
        undefined,
        requestId
      );
    case 504:
      return new ChatApiError(
        'AI_TIMEOUT',
        'The request timed out while waiting for the server. You can retry.',
        504,
        true,
        undefined,
        requestId
      );
    default:
      return new ChatApiError(
        'HTTP_ERROR',
        `Server returned status ${response.status} (${response.statusText || 'Request failed'}).`,
        response.status,
        false,
        undefined,
        requestId
      );
  }
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  noStore?: boolean;
  networkErrorMessage?: string;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const {
    method = 'GET',
    body,
    signal,
    noStore = false,
    networkErrorMessage = 'Unable to reach the backend server. Please verify your connection or wait for the server to wake up.',
  } = options;

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;

  const headers: Record<string, string> = {};
  const init: RequestInit = {
    method,
    credentials: 'include',
    signal,
    ...(noStore ? { cache: 'no-store' as RequestCache } : {}),
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }

  if (Object.keys(headers).length > 0) {
    init.headers = headers;
  }

  let response: Response;
  try {
    response = await fetch(url, init);
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') {
      throw err;
    }
    throw new ChatApiError('NETWORK_ERROR', networkErrorMessage, 0, true);
  }

  let parsedBody: unknown = null;
  if (response.status !== 204) {
    try {
      parsedBody = await response.json();
    } catch {
      parsedBody = null;
    }
  }

  if (!response.ok) {
    throw buildHttpApiError(response, parsedBody);
  }

  return parsedBody as T;
}