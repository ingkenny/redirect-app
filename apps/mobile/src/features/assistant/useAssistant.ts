import type { ChatMessage } from '@redirect/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { mockPublicPois } from '../fan/mocks/venue';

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

// TEMP: replace with api.ai.askAssistant from src/lib/api.ts once Rares/Robert ship it:
//   const res = await api.ai.askAssistant({ eventId, mode, messages: next });
async function askAssistant(mode: AssistantMode, messages: ChatMessage[]): Promise<string> {
  await new Promise((r) => setTimeout(r, 600));
  const q = (messages[messages.length - 1]?.content ?? '').toLowerCase();
  const names = (kind: string) =>
    mockPublicPois
      .filter((p) => p.kind === kind)
      .map((p) => p.name)
      .join(', ');

  if (q.includes('playing') || q.includes('now') || q.includes('lineup')) {
    return `Right now: live sets on ${names('stage')}. Check the Lineup tab for exact times.`;
  }
  if (q.includes('water') || q.includes('drink')) {
    return `Free water refill at: ${names('water')}. Stay hydrated! 💧`;
  }
  if (q.includes('food') || q.includes('eat') || q.includes('hungry')) {
    return `Food spots: ${names('food')}. All in the Food Court, centre of the map.`;
  }
  if (q.includes('toilet') || q.includes('wc')) {
    return `Toilets: ${names('wc')}.`;
  }
  return mode === 'fan'
    ? "I'm in demo mode. Try “What's playing now?”, “Nearest water?” or “Where can I eat?”."
    : 'Demo mode: assistant answers will come from the backend soon.';
}

export function useAssistant(mode: AssistantMode): UseAssistantResult {
  const initial = useCallback((): ChatMessage[] => [{ role: 'assistant', content: GREETING[mode] }], [mode]);
  const [messages, setMessages] = useState<ChatMessage[]>(initial);
  const [loading, setLoading] = useState(false);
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
        reply = await askAssistant(mode, next);
      } catch {
        reply = "Sorry, I couldn't reach the assistant. Check your connection and try again.";
      }
      if (!mounted.current || gen !== generation.current) return;
      setMessages((m) => [...m, { role: 'assistant', content: reply }]);
      setLoading(false);
    },
    [messages, mode],
  );

  const reset = useCallback(() => {
    generation.current += 1;
    setMessages(initial());
    setLoading(false);
  }, [initial]);

  return { messages, send, loading, reset };
}
