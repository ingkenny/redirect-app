import type { LiveOverview } from '@redirect/shared';
import { Card } from '@/components/ui/Card';

/** Big "posts covered right now" number, the headline of Live ops. */
export function CoverageCard({ overview }: { overview: LiveOverview | undefined }) {
  const covered = overview?.posts_covered ?? 0;
  const total = overview?.posts_total ?? 0;
  const pct = total ? Math.round((covered / total) * 100) : 0;
  const color = !total ? '#9583C4' : pct >= 90 ? '#2EF59A' : pct >= 60 ? '#FFC53D' : '#FF5A6E';
  return (
    <Card className="relative overflow-hidden p-6">
      <div aria-hidden className="absolute -top-16 -right-16 size-48 rounded-full opacity-20 blur-3xl" style={{ background: color }} />
      <p className="text-xs font-semibold tracking-[0.18em] text-dim uppercase">Posts covered now</p>
      <p className="mt-3 text-7xl leading-none font-black tabular-nums" style={{ color }}>
        {covered}
        <span className="text-3xl font-bold text-dim"> / {total}</span>
      </p>
      <div
        className="mt-5 h-2.5 overflow-hidden rounded-full bg-night"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Post coverage"
      >
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: color }} />
      </div>
      <p className="mt-2 text-sm text-muted">
        {total ? `${pct}% of active posts have someone checked in` : 'No shifts running right now'}
      </p>
    </Card>
  );
}
