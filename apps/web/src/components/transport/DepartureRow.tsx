'use client';
import Link from 'next/link';
import { Ban, Megaphone, RotateCcw } from 'lucide-react';
import { minutesUntil, type DepartureUpdate, type ShuttleDeparture, type ShuttleLine } from '@redirect/shared';
import { alertLink } from '@/lib/alert-link';
import { clock } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

/** When the bus actually leaves (scheduled + delay). */
export function leavesAt(d: ShuttleDeparture): string {
  return new Date(new Date(d.scheduled_at).getTime() + d.delay_min * 60_000).toISOString();
}

/** One bus on a line's board, with delay / cancel / back-on-time buttons. */
export function DepartureRow({
  departure: d,
  line,
  slug,
  now,
  busy,
  onUpdate,
}: {
  departure: ShuttleDeparture;
  line: ShuttleLine;
  slug: string;
  now: number;
  busy: boolean;
  onUpdate: (input: DepartureUpdate, message: string) => void;
}) {
  const at = leavesAt(d);
  const inMin = minutesUntil(at, now);
  const cancelled = d.status === 'cancelled';
  const late = d.delay_min > 0 && !cancelled;
  const bus = `${clock(d.scheduled_at)} bus to ${d.stop_name === line.stops[0] ? line.stops[line.stops.length - 1] : line.stops[0]}`;

  return (
    <li className={`flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line/40 px-5 py-3 ${cancelled ? 'opacity-60' : ''}`}>
      <div className="w-[84px] shrink-0">
        <span className={`font-display text-2xl tabular-nums ${cancelled ? 'text-dim line-through' : late ? 'text-warn' : 'text-neon'}`}>{clock(at)}</span>
        {late && (
          <span className="block text-[11px] text-dim">
            was <s>{clock(d.scheduled_at)}</s>
          </span>
        )}
      </div>
      <div className="w-[96px] shrink-0">
        <Badge tone={cancelled ? 'bad' : late ? 'warn' : 'ok'}>{cancelled ? 'Cancelled' : late ? `+${d.delay_min} min` : 'On time'}</Badge>
        {!cancelled && <span className="mt-1 block text-xs whitespace-nowrap text-dim">{inMin <= 0 ? 'leaving now' : `in ${inMin} min`}</span>}
      </div>
      <div className="ml-auto flex gap-1">
        {!cancelled && (
          <>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => onUpdate({ delay_min: d.delay_min + 5 }, `${bus}: +${d.delay_min + 5} min`)} title="5 minutes later">
              +5
            </Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => onUpdate({ delay_min: d.delay_min + 10 }, `${bus}: +${d.delay_min + 10} min`)} title="10 minutes later">
              +10
            </Button>
          </>
        )}
        {(late || cancelled) && (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => onUpdate({ status: 'on_time' }, `${bus} is back on time`)} title="Back on time">
            <RotateCcw className="size-3.5" />
          </Button>
        )}
        {!cancelled && (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => onUpdate({ status: 'cancelled' }, `${bus} cancelled`)} title="Cancel this bus" className="hover:text-bad">
            <Ban className="size-3.5" />
          </Button>
        )}
        {(late || cancelled) && (
          <Link
            href={alertLink(slug, {
              title: cancelled ? `${line.name} shuttle cancelled` : `${line.name} shuttle ${d.delay_min} min late`,
              body: cancelled
                ? `The ${clock(d.scheduled_at)} shuttle from ${d.stop_name} is cancelled. Please take the next one.`
                : `The ${clock(d.scheduled_at)} shuttle from ${d.stop_name} now leaves at ${clock(at)}.`,
              priority: cancelled ? 'warning' : 'info',
              isPublic: true,
            })}
            title="Tell the fans with a public alert"
            className="inline-flex size-8 items-center justify-center rounded-full text-magenta ring-1 ring-magenta/50 hover:bg-magenta/15"
          >
            <Megaphone className="size-3.5" />
          </Link>
        )}
      </div>
    </li>
  );
}
