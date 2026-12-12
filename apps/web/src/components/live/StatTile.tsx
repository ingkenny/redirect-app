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
    <Card className="flex flex-col justify-between p-5">
      <div className="flex items-center justify-between text-dim">
        <p className="text-xs font-semibold tracking-[0.18em] uppercase">{label}</p>
        {icon}
      </div>
      <p className="mt-3 text-5xl leading-none font-black tabular-nums" style={{ color }}>
        {value}
      </p>
      {sub && <p className="mt-2 text-sm text-muted">{sub}</p>}
    </Card>
  );
}
