import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';

export function StatTile({
  label,
  value,
  sub,
  color = '#FFFFFF',
  icon,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  color?: string;
  icon?: ReactNode;
}) {
  return (
    <Card className="relative flex flex-col justify-between overflow-hidden p-6">
      <div aria-hidden className="absolute -top-14 -right-14 size-40 rounded-full opacity-25 blur-3xl" style={{ background: color }} />
      <div className="flex items-center justify-between text-dim">
        <p className="tri font-display text-lg text-ink">{label}</p>
        {icon}
      </div>
      <p className="font-display mt-4 text-7xl tabular-nums" style={{ color, textShadow: `0 0 22px ${color}66` }}>
        {value}
      </p>
      {sub && <p className="mt-2 text-sm font-medium text-muted">{sub}</p>}
    </Card>
  );
}
