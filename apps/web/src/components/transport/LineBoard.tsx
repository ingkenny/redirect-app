'use client';
import { Bus } from 'lucide-react';
import type { DepartureUpdate, ShuttleDeparture, ShuttleLine } from '@redirect/shared';
import { DepartureRow } from './DepartureRow';

/** Departure board of one shuttle line, in one direction. */
export function LineBoard({
  line,
  from,
  departures,
  slug,
  now,
  pendingId,
  onUpdate,
}: {
  line: ShuttleLine;
  from: string;
  departures: ShuttleDeparture[];
  slug: string;
  now: number;
  pendingId: string | undefined;
  onUpdate: (departure: ShuttleDeparture, input: DepartureUpdate, message: string) => void;
}) {
  const to = from === line.stops[0] ? line.stops[line.stops.length - 1] : line.stops[0];
  return (
    <section className="poster-panel overflow-hidden rounded-3xl">
      <div aria-hidden className="h-1.5" style={{ background: line.color, boxShadow: `0 0 16px ${line.color}` }} />
      <header className="px-5 pt-4 pb-3">
        <h3 className="font-display flex items-center gap-2 text-2xl" style={{ color: line.color }}>
          <Bus className="size-5" /> {line.name}
        </h3>
        <p className="mt-1 text-xs text-dim">
          {from} → {to}
          {line.stops.length > 2 && ` · via ${line.stops.slice(1, -1).join(', ')}`}
        </p>
      </header>
      {departures.length ? (
        <ul>
          {departures.map((d) => (
            <DepartureRow
              key={d.id}
              departure={d}
              line={line}
              slug={slug}
              now={now}
              busy={pendingId === d.id}
              onUpdate={(input, message) => onUpdate(d, input, message)}
            />
          ))}
        </ul>
      ) : (
        <p className="border-t border-line/40 px-5 py-6 text-sm text-dim">No more buses in this direction tonight.</p>
      )}
    </section>
  );
}
