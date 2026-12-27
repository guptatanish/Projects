// Phase 10 Prompt Composer — Structured scope & detail_level controls, Markdown preview, and Send/Stop

import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import type { ChatDetailLevel, ProfileScopeFilter } from '../types/chat';

export interface ComposerPreferences {
  scope: ProfileScopeFilter;
  detailLevel: ChatDetailLevel;
}

export interface StarterPromptItem {
  label: string;
  scope?: ProfileScopeFilter;
}

interface MessageInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  onSend: (overridePrompt?: string, scopeOverride?: ProfileScopeFilter) => void;
  onStop: () => void;
  preferences?: ComposerPreferences;
  onChangePreferences?: (next: ComposerPreferences) => void;
  isLoading: boolean;
  isRateLimited?: boolean;
  rateLimitSecondsLeft?: number;
  isEmptyState?: boolean;
  starterPrompts?: StarterPromptItem[];
  maxLength?: number;
}

const SCOPE_OPTIONS: { id: ProfileScopeFilter; label: string; hint: string }[] = [
  { id: 'all', label: 'All', hint: 'Full profile' },
  { id: 'projects', label: 'Projects', hint: 'IAM, CV, enterprise-ui & projects' },
  { id: 'skills', label: 'Skills', hint: 'Tech stack & engineering practices' },
  { id: 'education', label: 'Education', hint: 'Degrees & milestones' },
  { id: 'overview', label: 'Overview', hint: 'High-level summary' },
];

function renderComposerInline(text: string): ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (!token) return null;
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code
          key={idx}
          className="px-1 py-0.5 mx-0.5 rounded bg-slate-800 text-indigo-200 font-mono text-[11px]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return <Fragment key={idx}>{token}</Fragment>;
  });
}

function ComposerMarkdownPreview({ text }: { text: string }) {
  if (!text.trim()) {
    return (
      <p className="text-sm text-slate-500 italic py-1">
        Nothing to preview yet — paste or type Markdown text in Edit mode.
      </p>
    );
  }

  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      blocks.push(
        <p key={`h-${i}`} className="font-semibold text-white text-sm mt-1.5 mb-0.5">
          {renderComposerInline(headingMatch[2])}
        </p>
      );
      i += 1;
      continue;
    }

    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="list-disc pl-5 my-1 space-y-0.5 text-sm text-slate-200">
          {items.map((item, idx) => (
            <li key={idx}>{renderComposerInline(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="list-decimal pl-5 my-1 space-y-0.5 text-sm text-slate-200">
          {items.map((item, idx) => (
            <li key={idx}>{renderComposerInline(item)}</li>
          ))}
        </ol>
      );
      continue;
    }

    blocks.push(
      <p key={`p-${i}`} className="my-1 first:mt-0 last:mb-0 text-sm text-slate-200 leading-relaxed">
        {renderComposerInline(line)}
      </p>
    );
    i += 1;
  }

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/90 px-3.5 py-2.5 max-h-44 overflow-y-auto">
      {blocks}
    </div>
  );
}

export function MessageInput({
  value,
  onChange,
  onSend,
  onStop,
  preferences,
  onChangePreferences,
  isLoading,
  isRateLimited = false,
  rateLimitSecondsLeft = 0,
  isEmptyState = false,
  starterPrompts = [],
  maxLength = 4000,
}: MessageInputProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [previewMarkdown, setPreviewMarkdown] = useState<boolean>(false);
  const [filterPopoverOpen, setFilterPopoverOpen] = useState<boolean>(false);
  const [focusDraft, setFocusDraft] = useState<string>(
    preferences?.scope && preferences.scope !== 'all' ? preferences.scope : ''
  );

  // Sync focus input draft when scope changes from buttons/select outside typing
  useEffect(() => {
    const nextDraft =
      preferences?.scope && preferences.scope !== 'all' ? preferences.scope : '';
    setFocusDraft((prev) => {
      if (prev.trim().toLowerCase() === nextDraft) return prev;
      return nextDraft;
    });
  }, [preferences?.scope]);

  // Close popover on Escape or outside click
  useEffect(() => {
    if (!filterPopoverOpen) return;

    const handleKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFilterPopoverOpen(false);
      }
    };

    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setFilterPopoverOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [filterPopoverOpen]);

  const trimmedLength = value.trim().length;
  const canSend = trimmedLength > 0 && !isLoading && !isRateLimited;

  useEffect(() => {
    if (previewMarkdown) return;
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(el.scrollHeight, 176);
    el.style.height = `${Math.max(nextHeight, 44)}px`;
  }, [value, previewMarkdown]);

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSend) return;
    setPreviewMarkdown(false);
    setFilterPopoverOpen(false);
    onSend();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (canSend) {
        setPreviewMarkdown(false);
        setFilterPopoverOpen(false);
        onSend();
      }
    }
  };

  const updatePref = <K extends keyof ComposerPreferences>(
    key: K,
    nextVal: ComposerPreferences[K]
  ) => {
    if (!preferences || !onChangePreferences) return;
    onChangePreferences({
      ...preferences,
      [key]: nextVal,
    });
  };

  const handleFocusInputChange = (raw: string) => {
    setFocusDraft(raw);
    const normalized = raw.trim().toLowerCase();
    if (!normalized) {
      updatePref('scope', 'all');
      return;
    }
    const matched = SCOPE_OPTIONS.find((s) => s.id === normalized);
    if (matched) {
      updatePref('scope', matched.id);
    }
  };

  return (
    <div ref={containerRef} className="w-full max-w-3xl mx-auto relative">
      {/* Scope Button Group + Filter Popover Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        {preferences && onChangePreferences ? (
          <div
            role="group"
            aria-label="Profile scope filter"
            className="inline-flex flex-wrap items-center rounded-xl border border-slate-800 bg-slate-900 p-0.5"
          >
            {SCOPE_OPTIONS.map((opt) => {
              const active = preferences.scope === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.hint}
                  onClick={() => updatePref('scope', opt.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-800 text-white shadow-2xs ring-1 ring-slate-700'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        ) : (
          <div />
        )}

        {preferences && onChangePreferences && (
          <button
            type="button"
            onClick={() => setFilterPopoverOpen((prev) => !prev)}
            aria-expanded={filterPopoverOpen}
            className="px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-900 text-[11px] font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            {filterPopoverOpen ? 'Close Options' : 'Response Options'}
          </button>
        )}
      </div>

      {/* Filter & Detail Level Popover */}
      {filterPopoverOpen && preferences && onChangePreferences && (
        <div
          role="dialog"
          aria-label="Response options"
          className="mb-2.5 rounded-2xl border border-slate-800 bg-slate-900 p-4 shadow-xl text-xs text-slate-200 space-y-3"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="font-semibold text-white">Scope &amp; Detail Level</span>
            <button
              type="button"
              onClick={() => setFilterPopoverOpen(false)}
              className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
            >
              Done
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Select: Detail Level */}
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-400">Detail Level</span>
              <select
                value={preferences.detailLevel}
                onChange={(e) =>
                  updatePref('detailLevel', e.target.value as ChatDetailLevel)
                }
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
              >
                <option value="concise">Concise</option>
                <option value="detailed">Detailed</option>
              </select>
            </label>

            {/* Combo Box (datalist): Focus Area (preserves partial typing without reset) */}
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-400">Focus Scope</span>
              <input
                type="text"
                list="profile-focus-suggestions"
                value={focusDraft}
                onChange={(e) => handleFocusInputChange(e.target.value)}
                onBlur={() => {
                  const normalized = focusDraft.trim().toLowerCase();
                  const matched = SCOPE_OPTIONS.find((s) => s.id === normalized);
                  if (matched) {
                    updatePref('scope', matched.id);
                    setFocusDraft(matched.id === 'all' ? '' : matched.id);
                  } else if (!normalized) {
                    updatePref('scope', 'all');
                    setFocusDraft('');
                  } else {
                    setFocusDraft(preferences.scope === 'all' ? '' : preferences.scope);
                  }
                }}
                placeholder="projects, skills, education, overview..."
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500"
              />
              <datalist id="profile-focus-suggestions">
                <option value="all" />
                <option value="projects" />
                <option value="skills" />
                <option value="education" />
                <option value="overview" />
              </datalist>
            </label>
          </div>
        </div>
      )}

      {/* Starter Prompt Chips on Empty State */}
      {isEmptyState && starterPrompts.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2 mb-3.5">
          {starterPrompts.map((item) => (
            <button
              key={item.label}
              type="button"
              disabled={isLoading || isRateLimited}
              onClick={() => {
                setPreviewMarkdown(false);
                onSend(item.label, item.scope);
              }}
              className="px-3 py-1.5 rounded-full border border-slate-800 bg-slate-900 hover:bg-slate-800 hover:border-slate-700 disabled:opacity-40 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {/* Main Composer Box */}
      <form
        onSubmit={handleFormSubmit}
        className="rounded-2xl border border-slate-800 bg-slate-900 p-3 shadow-sm focus-within:border-indigo-400/70 transition-colors"
      >
        <div className="flex items-end gap-2">
          {previewMarkdown ? (
            <div className="flex-1 min-w-0">
              <ComposerMarkdownPreview text={value} />
            </div>
          ) : (
            <textarea
              ref={textareaRef}
              rows={1}
              value={value}
              maxLength={maxLength}
              disabled={isLoading}
              onChange={(event) => onChange(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isRateLimited
                  ? `Rate limit active — wait ${rateLimitSecondsLeft}s before sending...`
                  : 'Ask a question or paste Markdown (e.g. **bold**, - list, `code`)...'
              }
              aria-label="Chat message input"
              className="flex-1 resize-none overflow-y-auto bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none disabled:opacity-60 leading-relaxed min-h-11 max-h-44"
            />
          )}

          {isLoading ? (
            <button
              type="button"
              onClick={onStop}
              className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-medium hover:bg-rose-500 transition-colors cursor-pointer shrink-0"
            >
              Stop
            </button>
          ) : (
            <button
              type="submit"
              disabled={!canSend}
              className="px-4 py-2 rounded-xl bg-indigo-500 text-white text-xs font-medium hover:bg-indigo-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
            >
              Send
            </button>
          )}
        </div>

        <div className="mt-2 pt-2 border-t border-slate-800 flex items-center justify-between gap-2 text-[11px] text-slate-400">
          <div className="flex items-center gap-3 min-w-0">
            <span className="truncate">
              {isRateLimited
                ? `Cooldown: ${rateLimitSecondsLeft}s remaining`
                : 'Enter to send • Shift + Enter for new line'}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setPreviewMarkdown((prev) => !prev)}
              className="font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              {previewMarkdown ? 'Edit' : 'Preview MD'}
            </button>

            <span>
              {value.length} / {maxLength}
            </span>
          </div>
        </div>
      </form>
    </div>
  );
}
