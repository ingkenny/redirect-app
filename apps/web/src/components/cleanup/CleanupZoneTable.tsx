'use client';
import { Pencil, Trash2, UserPlus } from 'lucide-react';
import type { CleanupZoneProgress } from '@redirect/shared';
import { CLEANUP_COLOR, CLEANUP_TONE } from '@/lib/format';
import { Badge, Dot } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CLEANUP_LABEL } from './cleanupMeta';

/** One row per zone being cleaned: status, crew assigned vs needed, checklist progress, actions. */
export function CleanupZoneTable({
  rows,
  selectedId,
  onSelect,
  onEdit,
  onAssign,
  onRemove,
  noun = 'cleanup',
}: {
  noun?: string;
  rows: CleanupZoneProgress[];
  selectedId: string | null;
  onSelect: (cleanupZoneId: string) => void;
  onEdit: (row: CleanupZoneProgress) => void;
  onAssign: (row: CleanupZoneProgress) => void;
  onRemove: (row: CleanupZoneProgress) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs uppercase tracking-wider text-dim">
            <th className="px-5 py-2 font-semibold">Zone</th>
            <th className="px-3 py-2 font-semibold">Status</th>
            <th className="px-3 py-2 font-semibold">Crew</th>
            <th className="px-3 py-2 font-semibold">Checklist</th>
            <th className="px-5 py-2" />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const { cleanup_zone: cz, zone, assignments } = row;
            const short = assignments.length < cz.required_volunteers;
            const items = cz.checklist.length;
            // Average share of the checklist ticked across the people assigned.
            const ticked = assignments.length
              ? Math.round(
                  (assignments.reduce((s, a) => s + cz.checklist.filter((c) => a.checklist_state[c.id]).length, 0) / (assignments.length * Math.max(items, 1))) * 100,
                )
              : 0;
            const selected = cz.id === selectedId;
            return (
              <tr
                key={cz.id}
                onClick={() => onSelect(cz.id)}
                className={`cursor-pointer border-t border-line/40 transition ${selected ? 'bg-raised/70' : 'hover:bg-raised/40'}`}
              >
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2.5">
                    <Dot color={CLEANUP_COLOR[cz.status]} />
                    <span className="font-display text-lg text-ink">{zone.name}</span>
                  </div>
                </td>
                <td className="px-3 py-3">
                  <Badge tone={CLEANUP_TONE[cz.status]}>{CLEANUP_LABEL[cz.status]}</Badge>
                </td>
                <td className="px-3 py-3">
                  <span className={`font-display text-lg tabular-nums ${short ? 'text-warn' : 'text-ok'}`}>
                    {assignments.length}/{cz.required_volunteers}
                  </span>
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-20 overflow-hidden rounded-full bg-raised ring-1 ring-line/50">
                      <div className="h-full rounded-full" style={{ width: `${ticked}%`, background: CLEANUP_COLOR[cz.status] }} />
                    </div>
                    <span className="text-xs text-muted tabular-nums">{items} items</span>
                  </div>
                </td>
                <td className="px-5 py-3" onClick={(e) => e.stopPropagation()}>
                  <div className="flex justify-end gap-1">
                    <Button size="sm" variant={assignments.length === 0 ? 'primary' : 'secondary'} onClick={() => onAssign(row)}>
                      <UserPlus className="size-3.5" /> Assign
                    </Button>
                    <Button size="sm" variant="ghost" aria-label={`Edit ${zone.name}`} onClick={() => onEdit(row)}>
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" aria-label={`Remove ${zone.name} from the ${noun}`} onClick={() => onRemove(row)}>
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
