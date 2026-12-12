'use client';
import { useEffect, useState } from 'react';
import { Plus, Wand2, X } from 'lucide-react';
import { cleanupZoneInputSchema, type ChecklistItem, type CleanupZone, type CleanupZoneInput, type Zone, type CleanupKind } from '@redirect/shared';
import { fieldErrors } from '@/lib/crud';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Input, Select } from '@/components/ui/Field';
import { defaultChecklist, newChecklistId, WORK_COPY } from './cleanupMeta';

/** Create or edit a setup or cleanup zone: which map zone, how many volunteers, the checklist. */
export function CleanupZoneDialog({
  kind = 'cleanup',
  open,
  eventId,
  editing,
  zones,
  takenZoneIds,
  suggest,
  saving,
  onClose,
  onSave,
}: {
  kind?: CleanupKind;
  open: boolean;
  eventId: string;
  editing: CleanupZone | null;
  zones: Zone[];
  /** Zones that already have a zone of this kind (not offered when creating). */
  takenZoneIds: Set<string>;
  /** Local suggestion for a zone (area-based, no AI). */
  suggest: (zoneId: string) => number;
  saving: boolean;
  onClose: () => void;
  onSave: (input: CleanupZoneInput) => void;
}) {
  const free = zones.filter((z) => !takenZoneIds.has(z.id) || z.id === editing?.zone_id);
  const [zoneId, setZoneId] = useState('');
  const [volunteers, setVolunteers] = useState('1');
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [newItem, setNewItem] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    const first = editing?.zone_id ?? free[0]?.id ?? '';
    setZoneId(first);
    setVolunteers(String(editing?.required_volunteers ?? (first ? suggest(first) : 1)));
    setChecklist(editing?.checklist ?? defaultChecklist(kind));
    setNewItem('');
    setErrors({});
    // Reset only when the dialog opens or switches target.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing?.id]);

  function addItem() {
    const label = newItem.trim();
    if (!label) return;
    setChecklist((c) => [...c, { id: newChecklistId(), label }]);
    setNewItem('');
  }

  function submit() {
    const input: CleanupZoneInput = {
      ...(editing ? { id: editing.id } : {}),
      event_id: eventId,
      zone_id: zoneId,
      kind,
      required_volunteers: Number(volunteers || 0),
      checklist: checklist.map((c) => ({ ...c, label: c.label.trim() })),
    };
    const parsed = cleanupZoneInputSchema.safeParse(input);
    if (!parsed.success) {
      const errs = fieldErrors(parsed.error.issues);
      setErrors(Object.keys(errs).length ? errs : { checklist: 'Check the checklist items.' });
      return;
    }
    onSave(input);
  }

  const suggestion = zoneId ? suggest(zoneId) : null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={editing ? `Edit ${WORK_COPY[kind].noun} zone` : `Add zone to ${WORK_COPY[kind].noun}`}
      description="Set how many volunteers it needs and what they must tick off before the zone counts as done."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={submit} disabled={!zoneId}>
            {editing ? 'Save' : 'Add zone'}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <Field label="Map zone" error={errors.zone_id}>
          <Select value={zoneId} disabled={!!editing} onChange={(e) => setZoneId(e.target.value)}>
            {free.length === 0 && <option value="">Every zone is already in the {WORK_COPY[kind].noun}</option>}
            {free.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          group
          label="Volunteers needed"
          error={errors.required_volunteers}
          hint={suggestion !== null ? `Suggested ${suggestion}, from the zone's size and the crew you have.` : undefined}
        >
          <div className="flex items-center gap-2">
            <div className="w-24">
              <Input inputMode="numeric" value={volunteers} onChange={(e) => setVolunteers(e.target.value.replace(/\D/g, ''))} />
            </div>
            {suggestion !== null && String(suggestion) !== volunteers && (
              <Button size="sm" variant="secondary" onClick={() => setVolunteers(String(suggestion))}>
                <Wand2 className="size-3.5" /> Use {suggestion}
              </Button>
            )}
          </div>
        </Field>

        <Field group label={`Checklist (${checklist.length})`} error={errors.checklist}>
          <ul className="space-y-2">
            {checklist.map((item, i) => (
              <li key={item.id} className="flex items-center gap-2">
                <span className="w-5 text-right font-display text-dim tabular-nums">{i + 1}</span>
                <div className="flex-1">
                  <Input
                    value={item.label}
                    maxLength={80}
                    onChange={(e) => setChecklist((c) => c.map((x) => (x.id === item.id ? { ...x, label: e.target.value } : x)))}
                  />
                </div>
                <Button size="sm" variant="ghost" aria-label={`Remove “${item.label}”`} onClick={() => setChecklist((c) => c.filter((x) => x.id !== item.id))}>
                  <X className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex items-center gap-2">
            <div className="flex-1">
              <Input
                placeholder="New item, e.g. Rake the sand"
                value={newItem}
                maxLength={80}
                onChange={(e) => setNewItem(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addItem();
                  }
                }}
              />
            </div>
            <Button size="sm" variant="secondary" onClick={addItem} disabled={!newItem.trim()}>
              <Plus className="size-3.5" /> Add
            </Button>
          </div>
        </Field>
      </div>
    </Dialog>
  );
}
