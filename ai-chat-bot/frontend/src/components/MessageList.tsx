// Phase 10 Message Feed — Renders `MessageBubble` items, `TypingIndicator`, and smooth auto-scroll

import { useEffect, useRef } from 'react';
import type { ChatMessageItem } from '../types/chat';
import { MessageBubble } from './MessageBubble';
import { TypingIndicator } from './TypingIndicator';

interface MessageListProps {
  messages: ChatMessageItem[];
  isLoading: boolean;
  onCopySuccess?: (label: string) => void;
}

export function MessageList({
  messages,
  isLoading,
  onCopySuccess,
}: MessageListProps) {
  const bottomMarkerRef = useRef<HTMLDivElement | null>(null);
  const prevCountRef = useRef<number>(messages.length);
  const prevLoadingRef = useRef<boolean>(isLoading);

  useEffect(() => {
    const countIncreased = messages.length > prevCountRef.current;
    const loadingStarted = isLoading && !prevLoadingRef.current;

    prevCountRef.current = messages.length;
    prevLoadingRef.current = isLoading;

    if (countIncreased || loadingStarted) {
      bottomMarkerRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, isLoading]);

  return (
    <div
      role="log"
      aria-live="polite"
      aria-label="Chat conversation"
      className="flex-1 overflow-y-auto px-4 py-6 bg-slate-950"
    >
      <div className="max-w-3xl mx-auto space-y-5">
        {messages.map((item) => (
          <MessageBubble
            key={item.id}
            message={item}
            onCopySuccess={onCopySuccess}
          />
        ))}

        {isLoading && <TypingIndicator />}

        <div ref={bottomMarkerRef} />
      </div>
    </div>
  );
}
