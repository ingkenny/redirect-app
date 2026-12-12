'use client';
import { useEffect, useState } from 'react';
import { PenLine, Trash2 } from 'lucide-react';
import { ZONE_KINDS, zoneInputSchema, type Point, type Zone, type ZoneInput, type ZoneKind } from '@redirect/shared';
import { SWATCHES, ZONE_KIND_LABEL } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select } from '@/components/ui/Field';
import { SwatchPicker } from '@/components/ui/SwatchPicker';

type Draft = { name: string; kind: ZoneKind; color: string; area_weight: string };
type Errors = Partial<Record<keyof Draft | 'polygon', string>>;

function draftFrom(zone: Zone | null, usedColors: string[]): Draft {
  if (zone) return { name: zone.name, kind: zone.kind, color: zone.color, area_weight: String(zone.area_weight) };
  const color = SWATCHES.find((c) => !usedColors.includes(c)) ?? SWATCHES[0]!;
  return { name: '', kind: 'general', color, area_weight: '1' };
}

/**
 * Name, kind, color and size of a zone. `zone` null = the polygon was just drawn.
 * The polygon itself is drawn on the map; "Redraw shape" sends the organizer back there.
 */
export function ZoneDrawer({
  eventId,
  zone,
  polygon,
  usedColors,
  poiCount,
  saving,
  onSave,
  onRedraw,
  onDelete,
  onCancel,
}: {
  eventId: string;
  zone: Zone | null;
  polygon: Point[];
  usedColors: string[];
  poiCount: number;
  saving: boolean;
  onSave: (input: ZoneInput) => void;
  onRedraw?: () => void;
  onDelete?: () => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState<Draft>(() => draftFrom(zone, usedColors));
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    setDraft(draftFrom(zone, usedColors));
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zone?.id]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  function submit() {
    const input: ZoneInput = {
      ...(zone ? { id: zone.id } : {}),
      event_id: eventId,
      name: draft.name,
      kind: draft.kind,
      polygon,
      color: draft.color,
      area_weight: Number(draft.area_weight),
    };
    const parsed = zoneInputSchema.safeParse(input);
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof Errors;
        if (key && !next[key]) next[key] = key === 'area_weight' ? 'Use a number above 0' : issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    onSave(input);
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <Field label="Name" error={errors.name}>
        <Input autoFocus value={draft.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Main Stage field" maxLength={80} />
      </Field>

      <Field label="Kind">
        <Select value={draft.kind} onChange={(e) => set('kind', e.target.value as ZoneKind)}>
          {ZONE_KINDS.map((k) => (
            <option key={k} value={k}>
              {ZONE_KIND_LABEL[k]}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Color" group>
        <SwatchPicker value={draft.color} onChange={(c) => set('color', c)} />
      </Field>

      <Field label="Area weight" error={errors.area_weight} hint="Relative size of the zone (1 = average). Bigger zones need more people at cleanup.">
        <Input type="number" min={0.1} step={0.1} value={draft.area_weight} onChange={(e) => set('area_weight', e.target.value)} className="max-w-32" />
      </Field>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-dim">
        <span className="font-mono">{polygon.length} corners</span>
        {zone && <span>· {poiCount === 1 ? '1 point inside' : `${poiCount} points inside`}</span>}
        {onRedraw && (
          <button type="button" onClick={onRedraw} className="inline-flex items-center gap-1 font-semibold text-magenta hover:underline">
            <PenLine className="size-3.5" /> Redraw shape
          </button>
        )}
      </div>
      {errors.polygon && <p className="text-xs text-bad">{errors.polygon}</p>}

      <div className="flex flex-wrap items-center gap-2 border-t border-line/60 pt-4">
        <Button type="submit" variant="primary" loading={saving}>
          {zone ? 'Save zone' : 'Create zone'}
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        {onDelete && (
          <Button variant="danger" size="sm" className="ml-auto" onClick={onDelete}>
            <Trash2 className="size-3.5" /> Delete
          </Button>
        )}
      </div>
    </form>
  );
}
