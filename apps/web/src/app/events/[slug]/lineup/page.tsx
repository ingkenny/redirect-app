'use client';
import { useMemo, useState } from 'react';
import { ListMusic, Radio } from 'lucide-react';
import { dayKey } from '@redirect/shared';
import { useEvent } from '@/lib/event-context';
import { dayLabel, SWATCHES } from '@/lib/format';
import { useNow } from '@/lib/use-now';
import { byId, useArtists, usePerformances, usePois, useZones } from '@/lib/queries';
import { Card, CardHeader } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { BigStat } from '@/components/ui/BigStat';
import { PageHeader } from '@/components/ui/PageHeader';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState, ErrorState, Loading } from '@/components/ui/States';
import { NowOnStage } from '@/components/lineup/NowOnStage';
import { PerformanceRow } from '@/components/lineup/PerformanceRow';
import { usePerformanceActions } from '@/components/lineup/usePerformanceActions';

export default function LineupPage() {
  const { event } = useEvent();
  const now = useNow(15_000);
  const perfQ = usePerformances();
  const artistsQ = useArtists();
  const pois = usePois().data ?? [];
  const zones = useZones().data ?? [];
  const actions = usePerformanceActions();
  const [day, setDay] = useState<string | null>(null);
  const [stageFilter, setStageFilter] = useState<Set<string>>(new Set());

  const performances = useMemo(() => perfQ.data ?? [], [perfQ.data]);
  const artists = byId(artistsQ.data);
  const stages = pois.filter((p) => p.kind === 'stage' && performances.some((x) => x.stage_poi_id === p.id));

  // A stage takes the color of its zone on the map, so the line-up and the map match.
  const zoneColor = new Map(zones.map((z) => [z.id, z.color]));
  const stageColor = (id: string) => {
    const stage = pois.find((p) => p.id === id);
    const i = stages.findIndex((s) => s.id === id);
    return (stage?.zone_id && zoneColor.get(stage.zone_id)) || SWATCHES[Math.max(0, i) % SWATCHES.length]!;
  };

  const days = useMemo(() => [...new Set(performances.map((p) => dayKey(p.starts_at)))].sort(), [performances]);
  const today = dayKey(new Date(now).toISOString());
  const shownDay = day ?? (days.includes(today) ? today : days[0]) ?? null;

  const rows = performances
    .filter((p) => dayKey(p.starts_at) === shownDay && (stageFilter.size === 0 || stageFilter.has(p.stage_poi_id)))
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));

  const liveCount = performances.filter((p) => p.status === 'live').length;
  const delayedCount = performances.filter((p) => p.status === 'delayed').length;

  const toggleStage = (id: string) =>
    setStageFilter((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Fans"
        title="Line-up"
        subtitle="Start sets, push delays and end them. The fan app updates the moment you click."
        actions={
          <div className="flex gap-6 text-right">
            <BigStat value={liveCount} label="live now" color="#39FF14" />
            <BigStat value={delayedCount} label="delayed" color="#FFC53D" />
          </div>
        }
      />

      {perfQ.isLoading || artistsQ.isLoading ? (
        <Loading label="Loading the line-up…" />
      ) : perfQ.error || artistsQ.error ? (
        <ErrorState
          error={perfQ.error ?? artistsQ.error}
          onRetry={() => {
            void perfQ.refetch();
            void artistsQ.refetch();
          }}
        />
      ) : !performances.length ? (
        <Card>
          <EmptyState title="No sets yet" icon={<ListMusic className="size-7" />}>
            The line-up is empty. Sets added to the event show up here.
          </EmptyState>
        </Card>
      ) : (
        <>
          <div>
            <h2 className="tri font-display mb-3 flex items-center gap-2 text-2xl">
              Now on stage <Radio className="size-4 text-dim" />
            </h2>
            <NowOnStage stages={stages} stageColor={stageColor} performances={performances} artists={artists} now={now} actions={actions} />
          </div>

          <Card>
            <CardHeader
              title="Running order"
              subtitle={shownDay ? `${dayLabel(shownDay)} · ${rows.length} sets` : undefined}
              icon={<ListMusic className="size-4" />}
              action={
                days.length > 1 && shownDay ? (
                  <Segmented value={shownDay} onChange={setDay} options={days.map((d, i) => ({ value: d, label: `Day ${i + 1} · ${dayLabel(d)}` }))} />
                ) : undefined
              }
            />
            {stages.length > 1 && (
              <div className="flex flex-wrap gap-1.5 px-6 pb-3">
                {stages.map((s) => (
                  <Chip key={s.id} selected={stageFilter.has(s.id)} onClick={() => toggleStage(s.id)} color={stageColor(s.id)}>
                    {s.name}
                  </Chip>
                ))}
              </div>
            )}
            {rows.length ? (
              <div className="overflow-x-auto pb-2">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-[11px] font-bold tracking-wider text-dim uppercase">
                      <th className="pb-2 pl-6 font-bold">Time</th>
                      <th className="pb-2 font-bold">Artist</th>
                      <th className="pb-2 font-bold">Stage</th>
                      <th className="pb-2 font-bold">Status</th>
                      <th className="pr-6 pb-2 text-right font-bold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((p) => (
                      <PerformanceRow
                        key={p.id}
                        performance={p}
                        artist={artists.get(p.artist_id)}
                        stageName={pois.find((s) => s.id === p.stage_poi_id)?.name ?? 'Unknown stage'}
                        stageColor={stageColor(p.stage_poi_id)}
                        slug={event.slug}
                        actions={actions}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState title="No sets match">Clear the stage filter.</EmptyState>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
