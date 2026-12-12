'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { DoorOpen, History, Megaphone, Navigation } from 'lucide-react';
import { rankExits, type ExitWithStatus, type GateStatus, type GateStatusInput } from '@redirect/shared';
import { api } from '@/lib/api';
import { alertLink } from '@/lib/alert-link';
import { useEvent } from '@/lib/event-context';
import { clock, errorMessage, QUEUE_META } from '@/lib/format';
import { keys } from '@/lib/keys';
import { useExits, usePois, useZones } from '@/lib/queries';
import { Card, CardHeader } from '@/components/ui/Card';
import { BigStat } from '@/components/ui/BigStat';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Field';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, QueryState } from '@/components/ui/States';
import { VenueCanvas } from '@/components/map/VenueCanvas';
import { GateCard } from '@/components/exits/GateCard';
import { useRecentChanges } from '@/lib/use-recent-changes';
import { AutopilotToggle } from '@/components/live/AutopilotToggle';

type LogEntry = { id: number; at: string; gate: string; text: string; color: string };

/** What changed between two snapshots of a gate, in words. */
function describeChange(before: GateStatus, after: GateStatus): { text: string; color: string } | null {
  if (before.is_open !== after.is_open) return after.is_open ? { text: 'opened', color: '#39FF14' } : { text: 'closed', color: '#A08FD6' };
  const parts: string[] = [];
  if (before.queue_level !== after.queue_level) parts.push(`queue ${QUEUE_META[after.queue_level].label.toLowerCase()}`);
  if (before.wait_min !== after.wait_min) parts.push(`${after.wait_min} min wait`);
  return parts.length ? { text: parts.join(' · '), color: QUEUE_META[after.queue_level].color } : null;
}

export default function ExitsPage() {
  const { event } = useEvent();
  const qc = useQueryClient();
  const router = useRouter();
  const exitsQ = useExits();
  const pois = usePois().data ?? [];
  const zones = useZones().data ?? [];
  const exits = exitsQ.data ?? [];
  const waitChanges = useRecentChanges(exitsQ.data, (x) => x.poi.id, (x) => x.gate.wait_min);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Where the crowd leaves from: a stage, by default the first one.
  const stages = pois.filter((p) => p.kind === 'stage');
  const [fromId, setFromId] = useState<string | null>(null);
  const from = fromId ?? stages[0]?.id ?? null;
  // Computed here from the live gates (same rankExits the fan app uses), so the recommended
  // exit changes the moment a queue, a wait or a gate's open state changes: no extra request.
  const fromPoi = pois.find((p) => p.id === from);
  const ranked = fromPoi ? rankExits(exits, fromPoi) : [];
  const best = ranked.find((r) => r.total_min !== null) ?? null;
  const fromName = stages.find((s) => s.id === from)?.name ?? 'the stages';

  // Session log: diff every new snapshot of the gates against the previous one.
  const [log, setLog] = useState<LogEntry[]>([]);
  const prev = useRef<Map<string, GateStatus> | null>(null);
  const seq = useRef(0);
  useEffect(() => {
    if (!exitsQ.data) return;
    const next = new Map(exitsQ.data.map((x) => [x.poi.id, x.gate]));
    if (prev.current) {
      const fresh: LogEntry[] = [];
      for (const x of exitsQ.data) {
        const before = prev.current.get(x.poi.id);
        const change = before && describeChange(before, x.gate);
        if (change) fresh.push({ id: ++seq.current, at: x.gate.updated_at, gate: x.poi.name, ...change });
      }
      if (fresh.length) setLog((l) => [...fresh, ...l].slice(0, 40));
    }
    prev.current = next;
  }, [exitsQ.data]);

  // Optimistic: the card changes at once and rolls back if the api refuses.
  const update = useMutation({
    mutationFn: ({ poiId, patch }: { poiId: string; patch: GateStatusInput }) => api.exits.updateGateStatus(poiId, patch),
    onMutate: ({ poiId, patch }) => {
      const before = qc.getQueryData<ExitWithStatus[]>(keys.exits(event.id));
      qc.setQueryData<ExitWithStatus[]>(keys.exits(event.id), (list) =>
        list?.map((x) => (x.poi.id === poiId ? { ...x, gate: { ...x.gate, ...patch } } : x)),
      );
      return { before };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.exits(event.id) }),
    onError: (e, _, ctx) => {
      if (ctx?.before) qc.setQueryData(keys.exits(event.id), ctx.before);
      toast.error(errorMessage(e));
    },
  });

  const open = exits.filter((x) => x.gate.is_open);
  const packed = open.filter((x) => x.gate.queue_level === 'high');
  const avgWait = open.length ? Math.round(open.reduce((s, x) => s + x.gate.wait_min, 0) / open.length) : 0;
  const exitByPoi = new Map(exits.map((x) => [x.poi.id, x]));

  // The alert goes to fans: say which gate to avoid (if any) and which one to use.
  const avoid = packed.find((x) => x.poi.id !== best?.poi.id);
  const redirectHref = best
    ? alertLink(event.slug, {
        title: `Use ${best.poi.name}`,
        body: `${avoid ? `${avoid.poi.name} is packed right now. ` : ''}${best.poi.name} is the fastest way out from ${fromName}: about ${best.total_min} min including the walk.`,
        priority: 'warning',
        isPublic: true,
      })
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="All night"
        title="Exits"
        subtitle="People leave at different times, so the gates run all through Live. Fans see the same queues and the recommended exit."
        actions={
          <div className="flex items-center gap-6 text-right">
            <AutopilotToggle />
            <BigStat value={`${open.length}/${exits.length}`} label="gates open" color="#39FF14" />
            <BigStat value={avgWait} label="avg wait (min)" color="#FFC53D" />
            <BigStat value={packed.length} label="packed" color="#FF5A6E" />
          </div>
        }
      />

      <QueryState query={exitsQ} loadingLabel="Loading gates…">
        {(list) =>
          list.length === 0 ? (
            <Card>
              <EmptyState title="No exit gates yet" icon={<DoorOpen className="size-7" />}>
                Add points of kind “Exit” in the map editor.
              </EmptyState>
            </Card>
          ) : (
            <div className="grid items-start gap-5 xl:grid-cols-5">
              <div className="space-y-5 xl:col-span-3">
                <div className="grid gap-4 md:grid-cols-2">
                  {list.map((x) => (
                    <div key={x.poi.id} id={`gate-${x.poi.id}`}>
                    <GateCard
                      exit={x}
                      selected={x.poi.id === selectedId}
                      recommended={x.poi.id === best?.poi.id}
                      saving={update.isPending && update.variables?.poiId === x.poi.id}
                      change={waitChanges.get(x.poi.id)}
                      onSelect={() => setSelectedId(x.poi.id === selectedId ? null : x.poi.id)}
                      onChange={(patch) => update.mutate({ poiId: x.poi.id, patch })}
                    />
                    </div>
                  ))}
                </div>

                <Card>
                  <CardHeader title="Changes this session" subtitle="Updates from you, the gate staff and the live feed" icon={<History className="size-4" />} />
                  <div className="px-5 pb-5">
                    {log.length === 0 ? (
                      <p className="text-sm text-dim">Nothing changed since you opened this page.</p>
                    ) : (
                      <ul className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
                        {log.map((e) => (
                          <li key={e.id} className="text-sm">
                            <div>
                              <span className="font-display tabular-nums text-neon">{clock(e.at)}</span>
                              <span className="mx-2 text-magenta">•</span>
                              <span className="font-semibold text-ink">{e.gate}</span>
                              <span className="ml-2" style={{ color: e.color }}>{e.text}</span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </Card>
              </div>

              <div className="space-y-5 xl:sticky xl:top-6 xl:col-span-2">
                <Card>
                  <CardHeader title="Gates on the map" subtitle="Colored by queue · click a gate to find its card" icon={<DoorOpen className="size-4" />} />
                  <div className="px-5 pb-5">
                    <VenueCanvas
                      pois={pois.filter((p) => exitByPoi.has(p.id) || p.id === from)}
                      zones={zones}
                      zoneStyle={() => ({ opacity: 0.06, label: null })}
                      selectedPoiId={selectedId}
                      poiStyle={(p) => {
                        const x = exitByPoi.get(p.id);
                        if (!x) return { size: 26, label: 'From here', labelSize: 40 };
                        const isOpen = x.gate.is_open;
                        return {
                          color: isOpen ? QUEUE_META[x.gate.queue_level].color : '#6B5C99',
                          pulse: isOpen && x.gate.queue_level === 'high',
                          dim: !isOpen,
                          size: 40,
                          labelSize: 44,
                          label: isOpen ? `${p.name} · ${x.gate.wait_min}′` : `${p.name} · closed`,
                        };
                      }}
                      onPoiClick={(p) => {
                        if (!exitByPoi.has(p.id)) return;
                        setSelectedId(p.id);
                        document.getElementById(`gate-${p.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }}
                      onMapClick={() => setSelectedId(null)}
                    />
                  </div>
                </Card>

                <Card>
                  <CardHeader title="Recommended exit" subtitle="Automatic: waiting plus walking time, updated with every gate change" icon={<Navigation className="size-4" />} />
                  <div className="space-y-4 px-5 pb-5">
                    {stages.length > 0 && (
                      <label className="flex items-center gap-3 text-sm text-muted">
                        <span className="shrink-0">Crowd leaving from</span>
                        <div className="flex-1">
                          <Select value={from ?? ''} onChange={(e) => setFromId(e.target.value)}>
                            {stages.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.name}
                              </option>
                            ))}
                          </Select>
                        </div>
                      </label>
                    )}
                    {!fromPoi ? (
                      <p className="text-sm text-dim">Add a stage on the map to rank the exits from it.</p>
                    ) : (
                      <ol className="space-y-2">
                        {ranked.map((r, i) => (
                          <li key={r.poi.id} className={`flex items-center justify-between rounded-2xl px-4 py-2.5 ring-1 ${i === 0 && r.total_min !== null ? 'bg-neon/10 ring-neon/60' : 'bg-night/50 ring-line/50'}`}>
                            <div className="font-display text-xl">
                              <span className="text-dim">{i + 1}.</span> <span className="text-ink">{r.poi.name}</span>
                            </div>
                            <div className="text-right text-xs text-muted">
                              {r.total_min === null ? (
                                <span>closed</span>
                              ) : (
                                <span>
                                  <span className="font-display text-xl text-ink tabular-nums">{r.total_min} min</span>
                                  <span className="ml-2">
                                    {r.gate.wait_min} wait + {r.walk_min} walk
                                  </span>
                                </span>
                              )}
                            </div>
                          </li>
                        ))}
                      </ol>
                    )}
                    {redirectHref ? (
                      <Button variant="accent" className="w-full" onClick={() => router.push(redirectHref)}>
                        <Megaphone className="size-4" /> Redirect fans to {best!.poi.name}
                      </Button>
                    ) : (
                      fromPoi && <p className="text-sm text-bad">Every gate is closed. Open one before sending fans out.</p>
                    )}
                    <p className="text-xs text-dim">Opens the alert composer prefilled as a public warning; you can edit it before sending.</p>
                  </div>
                </Card>
              </div>
            </div>
          )
        }
      </QueryState>
    </div>
  );
}
