// Gemini (Google AI Studio, free tier) through the REST generateContent API.
// Key: `supabase secrets set GEMINI_API_KEY=...`. Model: GEMINI_MODEL secret, default below.
import type { z } from 'npm:zod@4';

const MODEL = Deno.env.get('GEMINI_MODEL') ?? 'gemini-4-hydrogen';
const URL_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export class AiError extends Error {
  constructor(message: string, readonly status = 502) {
    super(message);
  }
}

interface GenerateOptions {
  system: string;
  /** A single prompt, or a whole conversation (assistant turns become Gemini's `model` role). */
  messages: string | ChatTurn[];
  /** Caps thinking + answer together. */
  maxOutputTokens?: number;
}

async function call({ system, messages, maxOutputTokens = 8192 }: GenerateOptions, asJson: boolean): Promise<string> {
  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) throw new AiError('GEMINI_API_KEY is not set', 500);
  const turns = typeof messages === 'string' ? [{ role: 'user' as const, content: messages }] : messages;
  const res = await fetch(`${URL_BASE}/${MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: turns.map((t) => ({ role: t.role === 'assistant' ? 'model' : 'user', parts: [{ text: t.content }] })),
      generationConfig: {
        maxOutputTokens,
        // Short, simple tasks: low thinking keeps answers fast and inside the free quota.
        thinkingConfig: { thinkingLevel: 'low' },
        ...(asJson ? { responseMimeType: 'application/json' } : {}),
      },
    }),
  });
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 300);
    if (res.status === 429) throw new AiError('The AI is busy (free quota reached). Try again in a minute.', 429);
    throw new AiError(`Gemini error ${res.status}: ${detail}`);
  }
  const data = await res.json();
  const parts: { text?: string; thought?: boolean }[] = data?.candidates?.[0]?.content?.parts ?? [];
  const text = parts.filter((p) => !p.thought && p.text).map((p) => p.text).join('').trim();
  if (!text) throw new AiError(`Gemini returned no text (${data?.candidates?.[0]?.finishReason ?? 'unknown'})`);
  return text;
}

/** Plain text answer. */
export function generateText(options: GenerateOptions): Promise<string> {
  return call(options, false);
}

/** JSON answer validated with zod; retries once if the model returns something invalid. */
export async function generateJson<S extends z.ZodType>(options: GenerateOptions, schema: S): Promise<z.output<S>> {
  let lastError = '';
  for (let attempt = 0; attempt < 2; attempt++) {
    const text = await call(options, true);
    try {
      const parsed = schema.safeParse(JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, '')));
      if (parsed.success) return parsed.data;
      lastError = parsed.error.issues[0]?.message ?? 'invalid shape';
    } catch {
      lastError = 'not JSON';
    }
  }
  throw new AiError(`Gemini returned invalid JSON: ${lastError}`);
}
