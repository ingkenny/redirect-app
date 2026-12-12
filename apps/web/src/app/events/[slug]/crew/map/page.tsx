'use client';
import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { BookOpen, Map as MapIcon, Phone } from 'lucide-react';
import { QUEUE_LEVELS, type QueueLevel } from '@redirect/shared';
import { api } from '@/lib/api';
import { useCrewInfo } from '@/lib/crew';
import { useEvent } from '@/lib/event-context';
import { errorMessage, POI_META, QUEUE_META, timeAgo } from '@/lib/format';
import { keys } from '@/lib/keys';
import { usePois, useZoneCrowd, useZones } from '@/lib/queries';
import { useRecentChanges } from '@/lib/use-recent-changes';
import { VenueCanvas } from '@/components/map/VenueCanvas';
import { CrowdHeat, crowdField, HeatLegend } from '@/components/live/CrowdHeat';
import { Card, CardHeader } from '@/components/ui/Card';
import { Toggle } from '@/components/ui/Field';
import { PageHeader } from '@/components/ui/PageHeader';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState, Loading, QueryState } from '@/components/ui/States';

const CROWD_LABEL: Record<QueueLevel, string> = { low: 'Quiet', medium: 'Busy', high: 'Packed' };

export default function CrewMapPage() {
  const { membership } = useEvent();
  const isLead = membership.role === 'lead';

  return (
    <div>
      <PageHeader
        eyebrow={isLead ? 'Team lead' : 'Staff'}
        title="Map & info"
        subtitle={
          isLead
            ? 'Crowd heatmap, live. Click a zone to report how busy it is. Crew rules and contacts below.'
            : 'Crowd heatmap, live, with every point on site. Crew rules and contacts below.'
        }
      />
      <div className="space-y-6">
        <CrowdMap canRate={isLead} />
        <CrewInfo />
      </div>
    </div>
  );
}

function CrowdMap({ canRate }: { canRate: boolean }) {
  const { event } = useEvent();
  const qc = useQueryClient();
  const poisQ = usePois();
  const zonesQ = useZones();
  const crowdQ = useZoneCrowd();
  const [labels, setLabels] = useState(true);
  const [zoneId, setZoneId] = useState<string | null>(null);

  const crowd = useMemo(() => new Map((crowdQ.data ?? []).map((c) => [c.zone_id, c])), [crowdQ.data]);
  const field = useMemo(() => crowdField(zonesQ.data ?? [], poisQ.data ?? [], crowd), [zonesQ.data, poisQ.data, crowd]);
  const changed = useRecentChanges(crowdQ.data, (c) => c.zone_id, (c) => QUEUE_LEVELS.indexOf(c.level));
  const selected = zonesQ.data?.find((z) => z.id === zoneId) ?? null;
  const selectedCrowd = selected ? crowd.get(selected.id) : undefined;

  const rate = useMutation({
    mutationFn: ({ id, level }: { id: string; level: QueueLevel }) => api.map.updateZoneCrowd(id, { level }),
    onSuccess: (c) => {
      qc.invalidateQueries({ queryKey: keys.zoneCrowd(event.id) });
      toast.success(`Crowd set to ${CROWD_LABEL[c.level]}. Fans see it on their map.`);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <Card>
      <CardHeader
        title="Venue"
        subtitle={canRate ? 'Crowd heatmap · click a zone to set its level' : 'Crowd heatmap · updates on its own'}
        icon={<MapIcon className="size-4" />}
        action={<Toggle checked={labels} onChange={setLabels} label={<span className="text-xs whitespace-nowrap text-muted">Labels</span>} />}
      />
      <div className="grid gap-6 px-6 pb-6 xl:grid-cols-[minmax(0,1fr)_18rem]">
        {poisQ.isLoading || zonesQ.isLoading ? (
          <Loading label="Loading map…" />
        ) : (
          <VenueCanvas
            pois={poisQ.data ?? []}
            zones={zonesQ.data ?? []}
            showLabels={labels}
            selectedZoneId={zoneId}
            onZoneClick={canRate ? (z) => setZoneId(z.id === zoneId ? null : z.id) : undefined}
            onMapClick={canRate ? () => setZoneId(null) : undefined}
            underlay={<CrowdHeat field={field} />}
            zoneStyle={(z) => {
              const c = crowd.get(z.id);
              const ch = changed.get(z.id);
              if (c && ch)
                return { fill: QUEUE_META[c.level].color, stroke: '#FFFFFF', opacity: 0.14, label: `${ch.dir === 'up' ? '▲' : '▼'} ${CROWD_LABEL[c.level]}` };
              return c ? { fill: QUEUE_META[c.level].color, opacity: 0.02, label: null } : { fill: z.color, opacity: 0.06, dashed: true, label: null };
            }}
            poiStyle={(p) => ({ size: 16, label: labels ? p.name.replace(/^Post:\s*/, '') : null, labelSize: 18 })}
            className="rounded-2xl"
          />
        )}
        <div className="space-y-4">
          <HeatLegend />
          {canRate &&
            (selected ? (
              <div className="space-y-3 rounded-2xl bg-night/60 p-4 ring-1 ring-line/50">
                <p className="text-xs font-bold tracking-wider text-dim uppercase">Zone</p>
                <p className="font-display text-3xl text-ink">{selected.name}</p>
                <p className="text-xs text-dim">
                  {selectedCrowd ? `${CROWD_LABEL[selectedCrowd.level]} · updated ${timeAgo(selectedCrowd.updated_at)}` : 'Nobody rated it yet'}
                </p>
                <Segmented
                  label="Crowd level"
                  value={selectedCrowd?.level ?? null}
                  disabled={rate.isPending}
                  options={QUEUE_LEVELS.map((l) => ({ value: l, label: CROWD_LABEL[l], color: QUEUE_META[l].color }))}
                  onChange={(level) => rate.mutate({ id: selected.id, level })}
                />
              </div>
            ) : (
              <p className="rounded-2xl border-[1.5px] border-dashed border-line/60 p-4 text-sm text-dim">
                Click a zone on the map to say how busy it is.
              </p>
            ))}
          <ul className="space-y-1.5 text-sm">
            {(['stage', 'medic', 'water', 'info', 'exit'] as const).map((k) => (
              <li key={k} className="flex items-center gap-2 text-muted">
                <span className="grid size-5 place-items-center rounded-full text-[10px] font-black text-night" style={{ background: POI_META[k].color }}>
                  {POI_META[k].glyph}
                </span>
                {POI_META[k].label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}

function CrewInfo() {
  const infoQ = useCrewInfo();
  return (
    <QueryState query={infoQ} loadingLabel="Loading crew info…">
      {({ pages, contacts }) => (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <Card className="h-fit">
            <CardHeader title="Crew info" subtitle="Rules and how-tos from the organizers" icon={<BookOpen className="size-4" />} />
            <div className="space-y-3 px-6 pb-6">
              {pages.length ? (
                pages.map((p) => (
                  <details key={p.id} className="group rounded-2xl bg-night/60 ring-1 ring-line/50">
                    <summary className="cursor-pointer list-none px-4 py-3 font-semibold text-ink group-open:text-neon">{p.title}</summary>
                    <p className="px-4 pb-4 text-sm whitespace-pre-line text-muted">{p.body_md.replace(/[#*_`>]/g, '')}</p>
                  </details>
                ))
              ) : (
                <EmptyState title="No crew pages yet" />
              )}
            </div>
          </Card>
          <Card className="h-fit">
            <CardHeader title="Who to call" icon={<Phone className="size-4" />} />
            <ul className="space-y-2 px-6 pb-6">
              {contacts.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 rounded-xl bg-night/60 px-4 py-3 ring-1 ring-line/50">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{c.name}</p>
                    <p className="text-xs text-dim">{c.role_label}</p>
                  </div>
                  <a
                    href={`tel:${c.phone}`}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-raised/80 px-3 py-1.5 text-xs font-semibold text-ink ring-1 ring-line hover:bg-raised"
                  >
                    <Phone className="size-3.5 text-neon" aria-hidden />
                    {c.phone}
                  </a>
                </li>
              ))}
              {!contacts.length && <li className="text-sm text-dim">No contacts yet.</li>}
            </ul>
          </Card>
        </div>
      )}
    </QueryState>
  );
}
