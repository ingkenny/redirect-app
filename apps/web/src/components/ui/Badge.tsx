import type { ReactNode } from 'react';
import type { Tone } from '@/lib/format';

// Solid "sticker" pills, like the stage labels on the posters.
const TONE: Record<Tone, string> = {
  neutral: 'bg-raised text-muted ring-line',
  info: 'bg-info/15 text-info ring-info/50',
  ok: 'bg-ok/15 text-ok ring-ok/50',
  warn: 'bg-warn/15 text-warn ring-warn/50',
  bad: 'bg-bad/15 text-bad ring-bad/55',
  accent: 'bg-magenta/15 text-magenta ring-magenta/55',
};

export function Badge({ tone = 'neutral', children, className = '' }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-sans text-[11px] leading-4 font-semibold tracking-[0.06em] whitespace-nowrap uppercase ring-1 ring-inset ${TONE[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/** Small colored dot, e.g. a team color. */
export function Dot({ color, className = '' }: { color: string; className?: string }) {
  return <span aria-hidden className={`inline-block size-2.5 shrink-0 rounded-full ${className}`} style={{ background: color, boxShadow: `0 0 8px ${color}` }} />;
}
