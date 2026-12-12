import type { ReactNode } from 'react';
import type { Tone } from '@/lib/format';

const TONE: Record<Tone, string> = {
  neutral: 'bg-raised text-muted border-line',
  info: 'bg-info/12 text-info border-info/35',
  ok: 'bg-ok/12 text-ok border-ok/35',
  warn: 'bg-warn/12 text-warn border-warn/35',
  bad: 'bg-bad/12 text-bad border-bad/40',
  accent: 'bg-magenta/12 text-magenta border-magenta/40',
};

export function Badge({ tone = 'neutral', children, className = '' }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap capitalize ${TONE[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/** Small colored dot, e.g. a team color. */
export function Dot({ color, className = '' }: { color: string; className?: string }) {
  return <span aria-hidden className={`inline-block size-2.5 shrink-0 rounded-full ${className}`} style={{ background: color }} />;
}
