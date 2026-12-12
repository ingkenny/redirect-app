'use client';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Bus } from 'lucide-react';
import type { DepartureUpdate, ShuttleDeparture } from '@redirect/shared';
import { api } from '@/lib/api';
import { useEvent } from '@/lib/event-context';
import { errorMessage } from '@/lib/format';
import { keys } from '@/lib/keys';
import { useNow } from '@/lib/use-now';
import { useDepartures, useShuttleLines } from '@/lib/queries';
import { BigStat } from '@/components/ui/BigStat';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState, ErrorState, Loading } from '@/components/ui/States';
import { leavesAt } from '@/components/transport/DepartureRow';
import { LineBoard } from '@/components/transport/LineBoard';

/** Buses per line shown on each board. */
const PER_LINE = 6;
/** A bus stays on the board this long after it left. */
const GRACE_MS = 2 * 60_000;

export default function TransportPage() {
  const { event } = useEvent();
  const qc = useQueryClient();
  const now = useNow(15_000);
  const linesQ = useShuttleLines();
  const depQ = useDepartures();
  const [direction, setDirection] = useState<'from' | 'to'>('from');

  const update = useMutation({
    mutationFn: ({ d, input }: { d: ShuttleDeparture; input: DepartureUpdate; message: string }) => api.transport.updateDeparture(d.id, input),
    onSuccess: (d, { message }) => {
      qc.setQueryData<ShuttleDeparture[]>(keys.departures(event.id), (list) => list?.map((x) => (x.id === d.id ? d : x)));
      toast.success(`${message}. Fans see it in the app.`);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const lines = linesQ.data ?? [];
  const departures = depQ.data ?? [];
  const upcoming = departures.filter((d) => new Date(leavesAt(d)).getTime() >= now - GRACE_MS);
  const nextHour = upcoming.filter((d) => d.status !== 'cancelled' && new Date(leavesAt(d)).getTime() <= now + 3_600_000).length;
  const late = upcoming.filter((d) => d.status === 'delayed').length;
  const cancelled = upcoming.filter((d) => d.status === 'cancelled').length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Fans"
        title="Shuttles"
        subtitle="Delay or cancel a bus in one click. Fans see the new times in the app and can be told with one alert."
        actions={
          <div className="flex gap-6 text-right">
            <BigStat value={nextHour} label="buses next hour" color="#39FF14" />
            <BigStat value={late} label="late" color="#FFC53D" />
            <BigStat value={cancelled} label="cancelled" color="#FF5A6E" />
          </div>
        }
      />

      {linesQ.isLoading || depQ.isLoading ? (
        <Loading label="Loading shuttles…" />
      ) : linesQ.error || depQ.error ? (
        <ErrorState
          error={linesQ.error ?? depQ.error}
          onRetry={() => {
            void linesQ.refetch();
            void depQ.refetch();
          }}
        />
      ) : !lines.length ? (
        <Card>
          <EmptyState title="No shuttle lines" icon={<Bus className="size-7" />} />
        </Card>
      ) : (
        <>
          <Segmented
            label="Direction"
            value={direction}
            onChange={setDirection}
            options={[
              { value: 'from', label: 'Leaving the festival' },
              { value: 'to', label: 'Coming to the festival' },
            ]}
          />
          <div className="grid items-start gap-5 md:grid-cols-2 xl:grid-cols-3">
            {lines.map((line) => {
              const from = direction === 'from' ? line.stops[0]! : line.stops[line.stops.length - 1]!;
              const board = upcoming
                .filter((d) => d.line_id === line.id && d.stop_name === from)
                .sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at))
                .slice(0, PER_LINE);
              return (
                <LineBoard
                  key={line.id}
                  line={line}
                  from={from}
                  departures={board}
                  slug={event.slug}
                  now={now}
                  pendingId={update.isPending ? update.variables?.d.id : undefined}
                  onUpdate={(d, input, message) => update.mutate({ d, input, message })}
                />
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
