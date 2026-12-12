'use client';
import { CLEANUP_STATUSES, type CleanupProgress, type Zone } from '@redirect/shared';
import { CLEANUP_COLOR } from '@/lib/format';
import { Dot } from '@/components/ui/Badge';
import { VenueCanvas } from '@/components/map/VenueCanvas';
import { CLEANUP_LABEL } from './cleanupMeta';

/** Venue map with every zone colored by cleanup status; zones outside the cleanup stay outlined. */
export function CleanupProgressMap({
  progress,
  zones,
  selectedId,
  onSelect,
  noun = 'cleanup',
}: {
  noun?: string;
  progress: CleanupProgress;
  zones: Zone[];
  selectedId: string | null;
  onSelect: (cleanupZoneId: string | null) => void;
}) {
  const byZone = new Map(progress.zones.map((r) => [r.zone.id, r]));
  const selectedZoneId = progress.zones.find((r) => r.cleanup_zone.id === selectedId)?.zone.id ?? null;

  return (
    <div className="space-y-3">
      <VenueCanvas
        zones={zones}
        selectedZoneId={selectedZoneId}
        zoneStyle={(z) => {
          const r = byZone.get(z.id);
          if (!r) return { fill: '#6B5C99', opacity: 0.04, dashed: true, label: null };
          const s = r.cleanup_zone.status;
          return {
            fill: CLEANUP_COLOR[s],
            opacity: s === 'verified' ? 0.55 : s === 'done' ? 0.42 : 0.3,
            label: `${z.name} · ${r.assignments.length}/${r.cleanup_zone.required_volunteers}`,
          };
        }}
        onZoneClick={(z) => onSelect(byZone.get(z.id)?.cleanup_zone.id ?? null)}
        onMapClick={() => onSelect(null)}
      />
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted">
        {CLEANUP_STATUSES.map((s) => (
          <li key={s} className="flex items-center gap-1.5">
            <Dot color={CLEANUP_COLOR[s]} /> {CLEANUP_LABEL[s]}
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="inline-block size-2.5 rounded-full border border-dashed border-dim" /> Not in the {noun}
        </li>
      </ul>
    </div>
  );
}
