'use client';
import { useEffect, useState } from 'react';
import { teamInputSchema, type CrewMember, type Team, type TeamInput } from '@redirect/shared';
import { fieldErrors } from '@/lib/crud';
import { ROLE_NAME } from '@/lib/alerts';
import { SWATCHES } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Input, Select } from '@/components/ui/Field';
import { SwatchPicker } from '@/components/ui/SwatchPicker';

/** Create (team null) or edit a team: name, color, lead. */
export function TeamDialog({
  open,
  eventId,
  team,
  members,
  usedColors,
  saving,
  onSave,
  onClose,
}: {
  open: boolean;
  eventId: string;
  team: Team | null;
  members: CrewMember[];
  usedColors: string[];
  saving: boolean;
  onSave: (input: TeamInput) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState('');
  const [color, setColor] = useState(SWATCHES[0]!);
  const [leadId, setLeadId] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setName(team?.name ?? '');
    setColor(team?.color ?? SWATCHES.find((c) => !usedColors.includes(c)) ?? SWATCHES[0]!);
    setLeadId(team?.lead_id ?? '');
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, team?.id]);

  // Leads first, then everyone else, so the obvious picks are on top.
  const candidates = [...members]
    .filter((m) => m.membership.role !== 'organizer')
    .sort((a, b) => Number(b.membership.role === 'lead') - Number(a.membership.role === 'lead') || a.profile.display_name.localeCompare(b.profile.display_name));

  function submit() {
    // upsert replaces the whole row: send every field.
    const input: TeamInput = { ...(team ? { id: team.id } : {}), event_id: eventId, name, color, lead_id: leadId || null };
    const parsed = teamInputSchema.safeParse(input);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error.issues));
    onSave(input);
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={team ? 'Edit team' : 'New team'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" loading={saving} onClick={submit}>
            {team ? 'Save team' : 'Create team'}
          </Button>
        </>
      }
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Field label="Name" error={errors.name ? 'Name the team' : null}>
          <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Entrance" maxLength={60} />
        </Field>
        <Field label="Color" group>
          <SwatchPicker value={color} onChange={setColor} />
        </Field>
        <Field label="Team lead" hint="Gets the team screen in the crew app and can reassign tasks.">
          <Select value={leadId} onChange={(e) => setLeadId(e.target.value)}>
            <option value="">No lead yet</option>
            {candidates.map((m) => (
              <option key={m.profile.id} value={m.profile.id}>
                {m.profile.display_name} · {ROLE_NAME[m.membership.role]}
              </option>
            ))}
          </Select>
        </Field>
      </form>
    </Dialog>
  );
}
