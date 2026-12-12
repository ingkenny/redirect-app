import type { LiveOverview } from '@redirect/shared';
import { Card } from '@/components/ui/Card';

/** Big "posts covered right now" number, the headline of Live ops. */
export function CoverageCard({ overview }: { overview: LiveOverview | undefined }) {
  const covered = overview?.posts_covered ?? 0;
  const total = overview?.posts_total ?? 0;
  const pct = total ? Math.round((covered / total) * 100) : 0;
  const color = !total ? '#A08FD6' : pct >= 90 ? '#39FF14' : pct >= 60 ? '#FFC53D' : '#FF5A6E';
  return (
    <Card className="relative overflow-hidden p-6">
      <div aria-hidden className="absolute -top-14 -right-14 size-40 rounded-full opacity-25 blur-3xl" style={{ background: color }} />
      <p className="tri font-display text-lg text-ink">Posts covered</p>
      <p className="font-display mt-4 text-7xl tabular-nums" style={{ color, textShadow: `0 0 22px ${color}66` }}>
        {covered}
        <span className="text-4xl text-dim"> / {total}</span>
      </p>
      <div
        className="mt-4 h-3 overflow-hidden rounded-full bg-night/80 ring-1 ring-line/60"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Post coverage"
      >
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: color, boxShadow: `0 0 12px ${color}` }} />
      </div>
      <p className="mt-2 text-sm font-medium text-muted">
        {total ? `${pct}% of active posts have someone checked in` : 'No shifts running right now'}
      </p>
    </Card>
  );
}
