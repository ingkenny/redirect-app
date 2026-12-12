'use client';
import { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { POI_KINDS, poiInputSchema, type Point, type Poi, type PoiInput, type PoiKind, type Zone } from '@redirect/shared';
import { POI_META } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select, Textarea, Toggle } from '@/components/ui/Field';

type Draft = { name: string; kind: PoiKind; description: string; zone_id: string; is_public: boolean };
type Errors = Partial<Record<keyof Draft, string>>;

function draftFrom(poi: Poi | null, suggestedZoneId: string | null): Draft {
  if (poi) {
    return { name: poi.name, kind: poi.kind, description: poi.description ?? '', zone_id: poi.zone_id ?? '', is_public: poi.is_public };
  }
  return { name: '', kind: 'stage', description: '', zone_id: suggestedZoneId ?? '', is_public: true };
}

/**
 * Create or edit a point of interest. `poi` null = a new point at `at`.
 * Validation uses the shared zod schema, so the form and the api agree.
 */
export function PoiForm({
  eventId,
  poi,
  at,
  zones,
  suggestedZoneId,
  saving,
  onSave,
  onDelete,
  onCancel,
}: {
  eventId: string;
  poi: Poi | null;
  at: Point;
  zones: Zone[];
  suggestedZoneId: string | null;
  saving: boolean;
  onSave: (input: PoiInput) => void;
  onDelete?: () => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState<Draft>(() => draftFrom(poi, suggestedZoneId));
  const [errors, setErrors] = useState<Errors>({});
  const zoneTouched = useRef(false);

  // Another point was selected: start over.
  useEffect(() => {
    setDraft(draftFrom(poi, suggestedZoneId));
    setErrors({});
    zoneTouched.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poi?.id]);

  // A new point moved into another zone: follow it unless the organizer picked one.
  useEffect(() => {
    if (!poi && !zoneTouched.current) setDraft((d) => ({ ...d, zone_id: suggestedZoneId ?? '' }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [suggestedZoneId]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  function pickKind(kind: PoiKind) {
    // Crew posts are crew-only by default; switching away from 'post' makes it public again.
    setDraft((d) => ({ ...d, kind, is_public: kind === 'post' ? false : d.kind === 'post' ? true : d.is_public }));
  }

  function submit() {
    const input: PoiInput = {
      ...(poi ? { id: poi.id } : {}),
      event_id: eventId,
      name: draft.name,
      kind: draft.kind,
      description: draft.description.trim() || null,
      x: at.x,
      y: at.y,
      zone_id: draft.zone_id || null,
      is_public: draft.is_public,
    };
    const parsed = poiInputSchema.safeParse(input);
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof Draft;
        if (key && !next[key]) next[key] = issue.message;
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
        <Input autoFocus value={draft.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Water point North" maxLength={80} />
      </Field>

      <Field label="Kind" group>
        <div className="grid grid-cols-5 gap-1.5">
          {POI_KINDS.map((k) => {
            const meta = POI_META[k];
            const active = draft.kind === k;
            return (
              <button
                key={k}
                type="button"
                aria-pressed={active}
                onClick={() => pickKind(k)}
                title={meta.label}
                className={`flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-[10px] font-bold tracking-wide uppercase ring-[1.5px] transition-colors ${
                  active ? 'bg-ink text-night ring-ink' : 'bg-night/60 text-muted ring-line hover:text-ink hover:ring-dim'
                }`}
              >
                <span
                  className="flex size-6 items-center justify-center rounded-full text-[11px] font-extrabold text-night"
                  style={{ background: meta.color }}
                  aria-hidden
                >
                  {meta.glyph}
                </span>
                <span className="w-full truncate text-center">{meta.label}</span>
              </button>
            );
          })}
        </div>
      </Field>

      <Field label="Zone" hint={!poi && suggestedZoneId ? 'Picked from where you clicked on the map.' : undefined}>
        <Select value={draft.zone_id} onChange={(e) => {
            zoneTouched.current = true;
            set('zone_id', e.target.value);
          }}>
          <option value="">No zone</option>
          {zones.map((z) => (
            <option key={z.id} value={z.id}>
              {z.name}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Description" error={errors.description} hint="Optional. Fans see it when they tap the pin.">
        <Textarea rows={3} value={draft.description} onChange={(e) => set('description', e.target.value)} maxLength={500} />
      </Field>

      <div className="space-y-1">
        <Toggle checked={draft.is_public} onChange={(v) => set('is_public', v)} label={draft.is_public ? 'Public: fans see it' : 'Crew only'} />
        {draft.kind === 'post' && draft.is_public && <p className="text-xs text-warn">Crew posts are usually hidden from fans.</p>}
      </div>

      <p className="font-mono text-xs text-dim">
        x {at.x.toFixed(3)} · y {at.y.toFixed(3)} {poi ? '· drag the pin to move it' : '· click the map again to move it'}
      </p>

      <div className="flex flex-wrap items-center gap-2 border-t border-line/60 pt-4">
        <Button type="submit" variant="primary" loading={saving}>
          {poi ? 'Save point' : 'Add point'}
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
