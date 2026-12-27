import { useEffect, useState, type FormEvent } from 'react';
import { ChatApiError } from '../services/api';
import { loginUser, registerUser } from '../services/auth.service';
import type { AuthUser } from '../types/chat';
import type { BackendStatus } from './ChatHeader';

interface AuthViewProps {
  isCheckingAuth: boolean;
  backendStatus: BackendStatus;
  initialError?: string | null;
  onRetryHealth: () => void;
  onAuthSuccess: (user: AuthUser, mode: 'login' | 'register') => Promise<void> | void;
}

const PORTFOLIO_TOPICS = [
  'IAM AI Assistant',
  'MultiZone CV',
  'enterprise-ui',
  'Full-Stack Architecture',
];

export function AuthView({
  isCheckingAuth,
  backendStatus,
  initialError = null,
  onRetryHealth,
  onAuthSuccess,
}: AuthViewProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(initialError);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [showColdStartHint, setShowColdStartHint] = useState<boolean>(false);

  useEffect(() => {
    setError(initialError);
  }, [initialError]);

  // Clear password from memory on unmount
  useEffect(() => {
    return () => {
      setPassword('');
    };
  }, []);

  // Show Render free-tier cold-start notice if initial session check or auth takes >5s
  useEffect(() => {
    if (!isCheckingAuth && !isSubmitting) {
      setShowColdStartHint(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setShowColdStartHint(true);
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [isCheckingAuth, isSubmitting]);

  const handleModeSwitch = (nextMode: 'login' | 'register') => {
    setAuthMode(nextMode);
    setError(null);
    setPassword('');
    setShowPassword(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const submittedPassword = password;

    try {
      const user =
        authMode === 'login'
          ? await loginUser({ email, password: submittedPassword })
          : await registerUser({
              email,
              full_name: fullName,
              password: submittedPassword,
            });

      setPassword('');
      await onAuthSuccess(user, authMode);
    } catch (err: unknown) {
      setPassword('');
      if (err instanceof ChatApiError) {
        setError(
          err.requestId ? `${err.message} (Ref: ${err.requestId})` : err.message
        );
      } else {
        setError('Authentication failed. Please check your credentials and try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const statusPill =
    backendStatus === 'online'
      ? { label: 'Server online', cls: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30' }
      : backendStatus === 'degraded'
        ? { label: 'Database degraded', cls: 'bg-amber-500/15 text-amber-200 border border-amber-500/30' }
        : backendStatus === 'offline'
          ? { label: 'Server waking / offline', cls: 'bg-rose-500/15 text-rose-300 border border-rose-500/30' }
          : { label: 'Checking server…', cls: 'bg-slate-800 text-slate-300 border border-slate-700' };

  if (isCheckingAuth) {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center bg-slate-950 px-4 text-slate-200">
        <div className="flex items-center gap-2.5 text-sm font-medium">
          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-slate-700 border-t-indigo-400"
          />
          <span>Checking your session…</span>
        </div>
        {showColdStartHint && (
          <p className="mt-3 max-w-sm text-center text-xs text-slate-400">
            Waking up the free-tier server—first visit can take 30–50 seconds. Thanks for waiting.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-full w-full flex items-center justify-center bg-slate-950 px-4 py-10 text-slate-100">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/90 p-6 shadow-xl shadow-black/30">
        <div className="flex items-start justify-between gap-2 mb-4">
          <div>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-indigo-500/15 border border-indigo-400/30 text-indigo-300">
              Tanish Gupta • AI Portfolio Assistant
            </span>
            <h1 className="text-lg font-semibold text-white mt-2">
              {authMode === 'login' ? 'Sign in to your workspace' : 'Create your account'}
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              {authMode === 'login'
                ? 'Explore projects, architecture, and skills with saved conversation history.'
                : 'Takes ~5 seconds — no email verification required.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onRetryHealth}
            title="Re-check backend status"
            className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-medium cursor-pointer ${statusPill.cls}`}
          >
            {statusPill.label}
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 mb-4">
          {PORTFOLIO_TOPICS.map((topic) => (
            <span
              key={topic}
              className="rounded-md border border-slate-800 bg-slate-950/70 px-2 py-0.5 text-[11px] text-slate-300"
            >
              {topic}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-2 rounded-xl border border-slate-800 bg-slate-950 p-1 mb-4 text-xs font-medium">
          <button
            type="button"
            onClick={() => handleModeSwitch('login')}
            className={`py-1.5 rounded-lg transition-colors cursor-pointer ${
              authMode === 'login'
                ? 'bg-slate-800 text-white shadow-2xs ring-1 ring-slate-700'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch('register')}
            className={`py-1.5 rounded-lg transition-colors cursor-pointer ${
              authMode === 'register'
                ? 'bg-slate-800 text-white shadow-2xs ring-1 ring-slate-700'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Register
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200"
          >
            {error}
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5 text-xs">
          {authMode === 'register' && (
            <label className="flex flex-col gap-1">
              <span className="font-medium text-slate-300">Full Name</span>
              <input
                type="text"
                required
                minLength={1}
                maxLength={120}
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your name"
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
              />
            </label>
          )}

          <label className="flex flex-col gap-1">
            <span className="font-medium text-slate-300">Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
            />
          </label>

          <div className="flex flex-col gap-1">
            <label htmlFor="auth-password" className="font-medium text-slate-300">
              Password
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                maxLength={128}
                autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-3 pr-14 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 rounded-xl bg-indigo-500 text-white text-xs font-medium hover:bg-indigo-400 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isSubmitting
              ? authMode === 'login'
                ? 'Signing in…'
                : 'Creating account…'
              : authMode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>

          {isSubmitting && showColdStartHint && (
            <p className="text-center text-[11px] text-slate-400">
              Waking up the free-tier server—this can take up to 50 seconds on a cold start.
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
