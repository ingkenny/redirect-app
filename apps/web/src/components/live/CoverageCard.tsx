import type { CSSProperties } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { LiveOverview } from '@redirect/shared';
import { Card } from '@/components/ui/Card';

/** Big "posts covered right now" number, the headline of Live ops. With href, the tile links to the details (the map). */
export function CoverageCard({ overview, href }: { overview: LiveOverview | undefined; href?: string }) {
  const covered = overview?.posts_covered ?? 0;
  const total = overview?.posts_total ?? 0;
  const pct = total ? Math.round((covered / total) * 100) : 0;
  const color = !total ? '#A08FD6' : pct >= 90 ? '#39FF14' : pct >= 60 ? '#FFC53D' : '#FF5A6E';
  const card = (
    <Card className="card-zoom h-full overflow-hidden p-6" style={{ '--glow': `${color}73` } as CSSProperties}>
      <div aria-hidden className="glow-breathe absolute -top-16 -right-16 -z-10 size-40 rounded-full blur-3xl" style={{ background: color }} />
      <div className="flex items-center justify-between">
        <p className="tri font-title text-lg text-ink">Posts covered</p>
        {href && (
          <ArrowUpRight
            aria-hidden
            className="size-4 -translate-x-1 translate-y-1 text-ink opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100"
          />
        )}
      </div>
      <p className="font-display mt-5 text-7xl tabular-nums" style={{ color, textShadow: `0 0 22px ${color}66` }}>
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
        <div className="bar-grow h-full rounded-full transition-[width] duration-700" style={{ width: `${pct}%`, background: color, boxShadow: `0 0 12px ${color}` }} />
      </div>
      <p className="mt-2 text-sm font-medium text-muted">
        {total ? `${pct}% of active posts have someone checked in` : 'No shifts running right now'}
      </p>
    </Card>
  );

  if (!href) return card;
  return (
    <Link href={href} className="group block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-magenta">
      {card}
    </Link>
  );
}
