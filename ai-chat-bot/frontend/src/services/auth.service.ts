// Phase 9.6 Auth Service — Option A (HTTPS + HttpOnly SameSite=Lax cookie + no-store fetch)

import type {
  AuthSessionResponse,
  AuthUser,
  LoginPayload,
  LogoutResponse,
  RegisterPayload,
} from '../types/chat';
import { apiRequest, ChatApiError } from './api';

function extractAuthUser(data: AuthSessionResponse | null | undefined): AuthUser {
  if (!data || !data.authenticated || !data.user || typeof data.user.email !== 'string') {
    throw new ChatApiError(
      'INVALID_RESPONSE',
      'Backend returned an unexpected authentication response.',
      500,
      false
    );
  }
  return data.user;
}

// Checks active HttpOnly session cookie via GET /api/auth/me; returns null on 401
export async function getCurrentUser(signal?: AbortSignal): Promise<AuthUser | null> {
  try {
    const data = await apiRequest<AuthSessionResponse>('/auth/me', {
      method: 'GET',
      noStore: true,
      signal,
      networkErrorMessage: 'Unable to verify session with the backend server.',
    });
    return data?.authenticated && data.user ? data.user : null;
  } catch (err) {
    if (err instanceof ChatApiError && (err.status === 401 || err.code === 'UNAUTHORIZED')) {
      return null;
    }
    throw err;
  }
}

// Authenticates via POST /api/auth/login (Option A: JSON body over TLS, cookie set by server)
export async function loginUser(
  payload: LoginPayload,
  signal?: AbortSignal
): Promise<AuthUser> {
  const email = payload.email.trim();
  const password = payload.password;

  if (!email || !password) {
    throw new ChatApiError(
      'VALIDATION_ERROR',
      'Email and password are required.',
      422,
      false
    );
  }

  const data = await apiRequest<AuthSessionResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
    noStore: true,
    signal,
    networkErrorMessage: 'Unable to reach the login service. Please try again.',
  });

  return extractAuthUser(data);
}

// Registers via POST /api/auth/register (`full_name`: 1-120 chars, `password`: min 8 chars)
export async function registerUser(
  payload: RegisterPayload,
  signal?: AbortSignal
): Promise<AuthUser> {
  const email = payload.email.trim();
  const full_name = payload.full_name.trim();
  const password = payload.password;

  if (!email) {
    throw new ChatApiError('VALIDATION_ERROR', 'Email is required.', 422, false);
  }
  if (full_name.length < 1 || full_name.length > 120) {
    throw new ChatApiError(
      'VALIDATION_ERROR',
      'Full name must be between 1 and 120 characters.',
      422,
      false
    );
  }
  if (password.length < 8 || password.length > 128) {
    throw new ChatApiError(
      'VALIDATION_ERROR',
      'Password must be between 8 and 128 characters.',
      422,
      false
    );
  }

  const data = await apiRequest<AuthSessionResponse>('/auth/register', {
    method: 'POST',
    body: { email, full_name, password },
    noStore: true,
    signal,
    networkErrorMessage: 'Unable to reach the registration service. Please try again.',
  });

  return extractAuthUser(data);
}

// Clears the HttpOnly session cookie via POST /api/auth/logout
export async function logoutUser(signal?: AbortSignal): Promise<LogoutResponse> {
  return apiRequest<LogoutResponse>('/auth/logout', {
    method: 'POST',
    noStore: true,
    signal,
    networkErrorMessage: 'Unable to reach the logout endpoint.',
  });
}