'use client';
import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Map as MapIcon } from 'lucide-react';
import { QUEUE_LEVELS, type QueueLevel } from '@redirect/shared';
import { api } from '@/lib/api';
import { COVERAGE_META, coverageByPost, type PostCoverage } from '@/lib/coverage';
import { useEvent } from '@/lib/event-context';
import { errorMessage, QUEUE_META, timeAgo } from '@/lib/format';
import { keys } from '@/lib/keys';
import { useAssignments, useIncidents, usePois, useShifts, useZoneCrowd, useZones } from '@/lib/queries';
import { useRecentChanges } from '@/lib/use-recent-changes';
import { Card, CardHeader } from '@/components/ui/Card';
import { Segmented } from '@/components/ui/Segmented';
import { Toggle } from '@/components/ui/Field';
import { Loading } from '@/components/ui/States';
import { MAP_H, MAP_W, VenueCanvas } from '@/components/map/VenueCanvas';
import { CrowdHeat, crowdField, densityLabel, HeatLegend, heatColor, zoneAverage } from './CrowdHeat';

// Crowd uses the same Free / Busy / Packed wording as queues elsewhere.
const CROWD_LABEL: Record<QueueLevel, string> = { low: 'Quiet', medium: 'Busy', high: 'Packed' };

/** Venue map for Live ops: post coverage, zone crowd (editable) and open incidents. */
export function LiveMap() {
  const { event } = useEvent();
  const qc = useQueryClient();
  const poisQ = usePois();
  const zonesQ = useZones();
  const crowdQ = useZoneCrowd();
  const shifts = useShifts().data ?? [];
  const assignments = useAssignments().data ?? [];
  const incidents = useIncidents().data ?? [];
  const [showAll, setShowAll] = useState(false);
  const [zoneId, setZoneId] = useState<string | null>(null);

  const setCrowd = useMutation({
    mutationFn: ({ id, level }: { id: string; level: QueueLevel }) => api.map.updateZoneCrowd(id, { level }),
    onSuccess: (c) => {
      qc.invalidateQueries({ queryKey: keys.zoneCrowd(event.id) });
      toast.success(`Crowd set to ${CROWD_LABEL[c.level]}. Fans see it on their map.`);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  // Zones whose crowd level just changed (by the autopilot or a person): outlined for a few seconds.
  const changed = useRecentChanges(crowdQ.data, (c) => c.zone_id, (c) => QUEUE_LEVELS.indexOf(c.level));
  const coverage = coverageByPost(shifts, assignments);
  const crowd = new Map((crowdQ.data ?? []).map((c) => [c.zone_id, c]));
  const pois = (poisQ.data ?? []).filter((p) => showAll || p.kind === 'post' || p.kind === 'stage');
  const openIncidents = incidents.filter((i) => i.status !== 'resolved' && i.x != null && i.y != null);
  const selected = zonesQ.data?.find((z) => z.id === zoneId) ?? null;
  const selectedCrowd = selected ? crowd.get(selected.id) : undefined;

  // Estimated density, rebuilt only when the map or a crowd level changes.
  const field = useMemo(
    () => crowdField(zonesQ.data ?? [], poisQ.data ?? [], new Map((crowdQ.data ?? []).map((c) => [c.zone_id, c]))),
    [zonesQ.data, poisQ.data, crowdQ.data],
  );
  const selectedAvg = selected && selectedCrowd ? zoneAverage(selected, field) : null;

  const counts = { covered: 0, partial: 0, uncovered: 0, idle: 0 } as Record<PostCoverage, number>;
  for (const p of poisQ.data ?? []) if (p.kind === 'post') counts[coverage.get(p.id) ?? 'idle']++;

  return (
    <Card>
      <CardHeader
        title="Venue"
        subtitle="Posts by coverage · crowd heatmap · click a zone to set its level"
        icon={<MapIcon className="size-4" />}
        action={<Toggle checked={showAll} onChange={setShowAll} label={<span className="text-xs whitespace-nowrap text-muted">All points</span>} />}
      />
      <div className="px-5 pb-5">
        {poisQ.isLoading || zonesQ.isLoading ? (
          <Loading label="Loading map…" />
        ) : (
          <VenueCanvas
            pois={pois}
            zones={zonesQ.data ?? []}
            selectedZoneId={zoneId}
            onZoneClick={(z) => setZoneId(z.id === zoneId ? null : z.id)}
            onMapClick={() => setZoneId(null)}
            underlay={<CrowdHeat field={field} />}
            zoneStyle={(z) => {
              const c = crowd.get(z.id);
              const ch = changed.get(z.id);
              if (c && ch)
                return {
                  fill: QUEUE_META[c.level].color,
                  stroke: '#FFFFFF',
                  opacity: 0.14,
                  label: `${ch.dir === 'up' ? '▲' : '▼'} ${CROWD_LABEL[c.level]}`,
                };
              // The heatmap shows where people are; the zone itself is only a thin outline.
              return c
                ? { fill: QUEUE_META[c.level].color, opacity: 0.02, label: null }
                : { fill: z.color, opacity: 0.06, dashed: true, label: null };
            }}
            poiStyle={(p) => {
              if (p.kind !== 'post') return { size: 18, label: null };
              const state = coverage.get(p.id) ?? 'idle';
              return {
                color: COVERAGE_META[state].color,
                pulse: state === 'uncovered',
                dim: state === 'idle',
                size: 26,
                labelSize: 30,
                label: p.name.replace(/^Post:\s*/, ''),
              };
            }}
          >
            {openIncidents.map((i) => (
              <g key={i.id} transform={`translate(${i.x! * MAP_W} ${i.y! * MAP_H})`} pointerEvents="none">
                <circle r={16} fill="#FF5A6E" className="pulse-ring" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
                <circle r={10} fill="#FF5A6E" stroke="#FFFFFF" strokeWidth={3} />
              </g>
            ))}
          </VenueCanvas>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
          {(Object.keys(COVERAGE_META) as PostCoverage[]).map((k) => (
            <span key={k} className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded-full" style={{ background: COVERAGE_META[k].color }} />
              {COVERAGE_META[k].label} <b className="text-ink tabular-nums">{counts[k]}</b>
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-full border-2 border-white bg-bad" /> Open incident
          </span>
          <HeatLegend />
        </div>

        {selected && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[1.5px] border-line/60 bg-night/60 p-4">
            <div>
              <p className="tri font-display text-2xl">{selected.name}</p>
              <p className="mt-0.5 text-xs text-dim">
                {selectedCrowd ? `${CROWD_LABEL[selectedCrowd.level]} · updated ${timeAgo(selectedCrowd.updated_at)}` : 'No crowd level yet'}
              </p>
            </div>
            {selectedAvg !== null && (
              <div className="text-right">
                <p className="font-display text-3xl leading-none tabular-nums" style={{ color: heatColor(selectedAvg) }}>
                  {Math.round(selectedAvg * 100)}%
                </p>
                <p className="mt-1 text-[11px] tracking-wider text-dim uppercase">avg density · {densityLabel(selectedAvg)}</p>
              </div>
            )}
            <Segmented
              label="Crowd level"
              value={selectedCrowd?.level ?? null}
              disabled={setCrowd.isPending}
              onChange={(level) => setCrowd.mutate({ id: selected.id, level })}
              options={QUEUE_LEVELS.map((l) => ({ value: l, label: CROWD_LABEL[l], color: QUEUE_META[l].color }))}
            />
          </div>
        )}
      </div>
    </Card>
  );
}
