import type { CSSProperties, ReactNode } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Card } from '@/components/ui/Card';

export function StatTile({
  label,
  value,
  sub,
  color = '#FFFFFF',
  icon,
  href,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  color?: string;
  icon?: ReactNode;
  /** Makes the whole tile a link to the page with the details. */
  href?: string;
}) {
  const tile = (
    <Card className="card-zoom flex h-full flex-col justify-between overflow-hidden p-6" style={{ '--glow': `${color}73` } as CSSProperties}>
      <div aria-hidden className="glow-breathe absolute -top-16 -right-16 -z-10 size-40 rounded-full blur-3xl" style={{ background: color }} />
      <div className="flex items-center justify-between text-dim">
        <p className="tri font-title text-lg text-ink">{label}</p>
        {href ? (
          <span className="relative size-4">
            <span className="absolute inset-0 transition-opacity duration-300 group-hover:opacity-0">{icon}</span>
            <ArrowUpRight
              aria-hidden
              className="absolute inset-0 size-4 -translate-x-1 translate-y-1 text-ink opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100"
            />
          </span>
        ) : (
          icon
        )}
      </div>
      <p className="font-display mt-5 text-7xl tabular-nums" style={{ color, textShadow: `0 0 22px ${color}66` }}>
        {value}
      </p>
      {sub && <p className="mt-2 text-sm font-medium text-muted">{sub}</p>}
    </Card>
  );

  if (!href) return tile;
  return (
    <Link href={href} className="group block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-magenta">
      {tile}
    </Link>
  );
}
