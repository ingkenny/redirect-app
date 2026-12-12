import type { ChatMessage } from '@redirect/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api';
import { useSession } from '../../lib/session';

export type AssistantMode = 'fan' | 'crew';

export type UseAssistantResult = {
  messages: ChatMessage[];
  send: (text: string) => Promise<void>;
  loading: boolean;
  reset: () => void;
};

const GREETING: Record<AssistantMode, string> = {
  fan: "Hey! I'm your festival guide. Ask me what's on, where to eat, or how to get out.",
  crew: 'Crew assistant ready. Ask about procedures, zones or incidents.',
};

export function useAssistant(mode: AssistantMode): UseAssistantResult {
  const initial = useCallback((): ChatMessage[] => [{ role: 'assistant', content: GREETING[mode] }], [mode]);
  const [messages, setMessages] = useState<ChatMessage[]>(initial);
  const [loading, setLoading] = useState(false);
  const eventId = useSession().eventId;
  const generation = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const send = useCallback(
    async (text: string) => {
      const content = text.trim();
      if (!content) return;
      const gen = generation.current;
      const next: ChatMessage[] = [...messages, { role: 'user', content }];
      setMessages(next);
      setLoading(true);
      let reply: string;
      try {
        if (!eventId) throw new Error('No event');
        reply = (await api.ai.askAssistant(eventId, next, mode)).content;
      } catch {
        reply = "Sorry, I couldn't reach the assistant. Check your connection and try again.";
      }
      if (!mounted.current || gen !== generation.current) return;
      setMessages((m) => [...m, { role: 'assistant', content: reply }]);
      setLoading(false);
    },
    [messages, mode, eventId],
  );

  const reset = useCallback(() => {
    generation.current += 1;
    setMessages(initial());
    setLoading(false);
  }, [initial]);

  return { messages, send, loading, reset };
}
