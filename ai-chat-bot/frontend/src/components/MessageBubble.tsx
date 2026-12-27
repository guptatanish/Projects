// Phase 10 Message Bubble — Safe Markdown, RAG & Cached badges, source citations, and UiDirectiveRenderer

import { useState } from 'react';
import type { ChatMessageItem } from '../types/chat';
import { MarkdownContent } from '../utils/markdown';
import { UiDirectiveRenderer } from './UiDirectiveRenderer';

interface MessageBubbleProps {
  message: ChatMessageItem;
  onCopySuccess?: (label: string) => void;
}

function getModeBadgeProps(mode: string): { label: string; title: string; isRag: boolean } {
  if (mode === 'multi_agent_rag') {
    return {
      label: 'Multi-Agent RAG',
      title: 'Generated via multi-agent retrieval-augmented pipeline',
      isRag: true,
    };
  }
  if (mode === 'pgvector_rag') {
    return {
      label: 'pgvector RAG',
      title: 'Grounded via top-K cosine similarity retrieval',
      isRag: true,
    };
  }
  return {
    label: mode,
    title: 'Answered using base profile instructions',
    isRag: false,
  };
}

export function MessageBubble({ message, onCopySuccess }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  const [copied, setCopied] = useState<boolean>(false);

  const modeBadge = !isUser && message.mode ? getModeBadgeProps(message.mode) : null;
  const sources = !isUser && Array.isArray(message.sources) ? message.sources : [];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopied(true);
      onCopySuccess?.('Response copied to clipboard');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <div className={`flex items-start gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {/* Assistant Avatar */}
      {!isUser && (
        <div className="h-8 w-8 rounded-full bg-indigo-500 text-white text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
          AI
        </div>
      )}

      {/* Message Column */}
      <div className={`flex flex-col max-w-[85%] ${isUser ? 'items-end' : 'items-start'}`}>
        {/* Metadata Row: Author + Mode/Cached/Model Badges + Time */}
        <div className="flex flex-wrap items-center gap-1.5 mb-1 px-1 text-[11px] text-slate-400">
          <span className="font-medium text-slate-300">
            {isUser ? 'You' : 'Assistant'}
          </span>

          {modeBadge && (
            <span
              title={modeBadge.title}
              className={`px-1.5 py-0.5 rounded font-medium ${
                modeBadge.isRag
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : 'bg-slate-800 text-slate-300 border border-slate-700'
              }`}
            >
              {modeBadge.label}
            </span>
          )}

          {!isUser && message.cached && (
            <span
              title="Served from response cache"
              className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-200 border border-amber-500/30 font-medium"
            >
              Cached
            </span>
          )}

          {!isUser && message.model && (
            <span
              title="Model that generated this reply"
              className="px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-400/30 font-medium"
            >
              {message.model}
            </span>
          )}

          <span>{message.createdAt}</span>
        </div>

        {/* Bubble Surface */}
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
            isUser
              ? 'bg-indigo-600 text-white whitespace-pre-wrap'
              : 'bg-slate-900 border border-slate-800 text-slate-100'
          }`}
        >
          {isUser ? (
            message.text
          ) : (
            <>
              <MarkdownContent content={message.text} />
              <UiDirectiveRenderer directive={message.uiRenderDirective} />
            </>
          )}
        </div>

        {/* Grounded Sources Citation Chips */}
        {!isUser && sources.length > 0 && (
          <div
            aria-label="Referenced sources"
            className="mt-2 px-1 flex flex-wrap items-center gap-1.5"
          >
            <span className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
              Sources:
            </span>
            {sources.map((src) => (
              <span
                key={`${src.id}-${src.source_key}`}
                title={src.source_key}
                className="inline-flex items-center gap-1 rounded-full border border-slate-800 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-300"
              >
                <span className="font-medium text-white">{src.title}</span>
                {src.section && (
                  <span className="text-slate-500">• {src.section}</span>
                )}
              </span>
            ))}
          </div>
        )}

        {/* Assistant Footer Actions: Copy */}
        {!isUser && (
          <div className="mt-1.5 px-1 flex items-center gap-3 text-[11px] text-slate-400">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        )}
      </div>

      {/* User Avatar */}
      {isUser && (
        <div className="h-8 w-8 rounded-full bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
          You
        </div>
      )}
    </div>
  );
}
