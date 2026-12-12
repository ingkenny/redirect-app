'use client';
import type { RecentChange } from '@/lib/use-recent-changes';

/** Short-lived "▲ +2 min" next to a wait that just changed. */
export function WaitDelta({ change }: { change: RecentChange | undefined }) {
  if (!change) return null;
  const up = change.dir === 'up';
  return (
    <span
      key={change.delta}
      className={`wait-delta ml-2 inline-block rounded-full px-2 py-0.5 align-middle font-sans text-xs font-bold tabular-nums ${up ? 'bg-bad/20 text-bad' : 'bg-ok/20 text-ok'}`}
    >
      {up ? '▲ +' : '▼ −'}
      {Math.abs(change.delta)} min
    </span>
  );
}
