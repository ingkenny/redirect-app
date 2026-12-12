'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { DoorOpen, Navigation } from 'lucide-react';
import { rankExits, type ExitWithStatus, type GateStatusInput } from '@redirect/shared';
import { api } from '@/lib/api';
import { useMyShift } from '@/lib/crew';
import { useEvent } from '@/lib/event-context';
import { errorMessage, QUEUE_META, timeAgo } from '@/lib/format';
import { keys } from '@/lib/keys';
import { useExits, usePois, useZones } from '@/lib/queries';
import { useNow } from '@/lib/use-now';
import { useRecentChanges } from '@/lib/use-recent-changes';
import { GateCard } from '@/components/exits/GateCard';
import { WaitDelta } from '@/components/exits/WaitDelta';
import { VenueCanvas } from '@/components/map/VenueCanvas';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, QueryState } from '@/components/ui/States';

export default function CrewExitsPage() {
  const { event, membership } = useEvent();
  const qc = useQueryClient();
  const now = useNow(30_000);
  const exitsQ = useExits();
  const shiftQ = useMyShift();
  const pois = usePois().data ?? [];
  const zones = useZones().data ?? [];
  const waitChanges = useRecentChanges(exitsQ.data, (x) => x.poi.id, (x) => x.gate.wait_min);

  // Only the person whose current post is a gate may update it (the api checks this too).
  const current = shiftQ.data;
  const onShift =
    !!current && now >= new Date(current.shift.starts_at).getTime() && now < new Date(current.shift.ends_at).getTime();
  const myGate = onShift ? exitsQ.data?.find((x) => x.poi.id === current.post?.id) : undefined;

  const from = current?.post ?? null;
  const ranked = from && exitsQ.data ? rankExits(exitsQ.data, from) : [];
  const best = ranked.find((r) => r.total_min !== null) ?? null;

  const update = useMutation({
    mutationFn: ({ poiId, patch }: { poiId: string; patch: GateStatusInput }) => api.exits.updateGateStatus(poiId, patch),
    onMutate: ({ poiId, patch }) => {
      const before = qc.getQueryData<ExitWithStatus[]>(keys.exits(event.id));
      qc.setQueryData<ExitWithStatus[]>(keys.exits(event.id), (list) =>
        list?.map((x) => (x.poi.id === poiId ? { ...x, gate: { ...x.gate, ...patch } } : x)),
      );
      return { before };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.before) qc.setQueryData(keys.exits(event.id), ctx.before);
      toast.error(errorMessage(e));
    },
    onSuccess: () => toast.success('Gate updated. Fans get the new fastest exit right away.'),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.exits(event.id) }),
  });

  return (
    <div>
      <PageHeader
        eyebrow={membership.role === 'lead' ? 'Team lead' : 'Staff'}
        title="Exits"
        subtitle={
          myGate
            ? `You are on ${myGate.poi.name}. Keep its queue and wait up to date; fans are sent to the fastest gate.`
            : 'Every exit gate, live. Staff posted at a gate update it from here or the app.'
        }
      />
      <QueryState query={exitsQ} loadingLabel="Loading exits…">
        {(exits) =>
          !exits.length ? (
            <Card className="p-6">
              <EmptyState title="No exit gates yet" icon={<DoorOpen className="size-8" />}>
                The organizers add exits on the map.
              </EmptyState>
            </Card>
          ) : (
            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
              <div className="space-y-6">
                {myGate && (
                  <Card>
                    <CardHeader title="Your gate" subtitle="Changes go live to every fan phone." />
                    <div className="px-6 pb-6">
                      <GateCard
                        exit={myGate}
                        selected={false}
                        recommended={myGate.poi.id === best?.poi.id}
                        saving={update.isPending}
                        change={waitChanges.get(myGate.poi.id)}
                        onSelect={() => {}}
                        onChange={(patch) => update.mutate({ poiId: myGate.poi.id, patch })}
                      />
                    </div>
                  </Card>
                )}
                {best && from && (
                  <Card className="p-6">
                    <p className="flex items-center gap-2 text-xs font-bold tracking-wider text-dim uppercase">
                      <Navigation className="size-4 text-neon" aria-hidden /> Fastest exit from your post
                    </p>
                    <p className="font-display mt-1 text-4xl text-neon">{best.poi.name}</p>
                    <p className="text-sm text-muted">
                      {best.total_min} min in total · {best.walk_min} min walk + {best.gate.wait_min} min queue. Point fans there.
                    </p>
                  </Card>
                )}
                <Card>
                  <CardHeader title="All gates" subtitle="Live" />
                  <ul className="space-y-3 px-6 pb-6">
                    {exits.map((x) => {
                      const lvl = QUEUE_META[x.gate.queue_level];
                      const open = x.gate.is_open;
                      const change = waitChanges.get(x.poi.id);
                      return (
                        <li
                          key={x.poi.id}
                          className={`flex items-center gap-3 rounded-2xl bg-night/60 px-4 py-3 ring-1 ring-line/50 ${open ? '' : 'opacity-60'}`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-ink">
                              {x.poi.name} {x.poi.id === myGate?.poi.id && <span className="text-xs text-magenta">(yours)</span>}
                            </p>
                            <p className="text-xs text-dim">Updated {timeAgo(x.gate.updated_at)}</p>
                          </div>
                          {open ? <Badge tone={lvl.tone}>{lvl.label}</Badge> : <Badge>Closed</Badge>}
                          <span
                            key={x.gate.wait_min}
                            className={`font-display w-20 text-right text-2xl tabular-nums ${change ? 'wait-flash' : ''}`}
                            style={{ color: open ? lvl.color : '#A08FD6' }}
                          >
                            {open ? `${x.gate.wait_min}m` : '—'}
                          </span>
                          {open && <WaitDelta change={change} />}
                        </li>
                      );
                    })}
                  </ul>
                </Card>
              </div>
              <Card className="h-fit">
                <CardHeader title="Map" subtitle="Gates by queue · green is quick" />
                <div className="px-6 pb-6">
                  <VenueCanvas
                    pois={pois.filter((p) => p.kind === 'exit' || p.id === from?.id)}
                    zones={zones}
                    selectedPoiId={myGate?.poi.id ?? best?.poi.id}
                    zoneStyle={() => ({ opacity: 0.05, label: null })}
                    poiStyle={(p) => {
                      if (p.kind !== 'exit') return { size: 16, label: 'You', labelSize: 24, color: '#FF2BD6' };
                      const x = exits.find((e) => e.poi.id === p.id);
                      const color = !x ? undefined : x.gate.is_open ? QUEUE_META[x.gate.queue_level].color : '#6B5C99';
                      return {
                        color,
                        size: 24,
                        labelSize: 26,
                        pulse: p.id === best?.poi.id,
                        label: x ? `${p.name} · ${x.gate.is_open ? `${x.gate.wait_min}m` : 'closed'}` : p.name,
                      };
                    }}
                    className="rounded-2xl"
                  />
                </div>
              </Card>
            </div>
          )
        }
      </QueryState>
    </div>
  );
}
