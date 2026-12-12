'use client';
import { useEffect, useState } from 'react';
import { inviteCodeInputSchema, ROLES, type InviteCode, type InviteCodeInput, type Role, type Team } from '@redirect/shared';
import { fieldErrors } from '@/lib/crud';
import { ROLE_NAME } from '@/lib/alerts';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Input, Select } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';

/** New code (invite null) or edit an existing one (the code itself stays). */
export function InviteDialog({
  open,
  eventId,
  invite,
  teams,
  saving,
  onSave,
  onClose,
}: {
  open: boolean;
  eventId: string;
  invite: InviteCode | null;
  teams: Team[];
  saving: boolean;
  onSave: (input: InviteCodeInput) => void;
  onClose: () => void;
}) {
  const [code, setCode] = useState('');
  const [role, setRole] = useState<Role>('volunteer');
  const [teamId, setTeamId] = useState('');
  const [maxUses, setMaxUses] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setCode(invite?.code ?? '');
    setRole(invite?.role ?? 'volunteer');
    setTeamId(invite?.team_id ?? teams[0]?.id ?? '');
    setMaxUses(invite?.max_uses ? String(invite.max_uses) : '');
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, invite?.code]);

  function submit() {
    const input: InviteCodeInput = {
      ...(code.trim() ? { code: code.trim() } : {}),
      event_id: eventId,
      role,
      // Organizers run the whole event, they belong to no team.
      team_id: role === 'organizer' ? null : teamId || null,
      max_uses: maxUses ? Number(maxUses) : null,
    };
    const parsed = inviteCodeInputSchema.safeParse(input);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error.issues));
    onSave(input);
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={invite ? `Edit ${invite.code}` : 'New invite code'}
      description="Whoever types this code in the crew app joins with this role and team."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" loading={saving} onClick={submit}>
            {invite ? 'Save code' : 'Create code'}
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
        <Field label="Role" group>
          <Segmented value={role} onChange={setRole} options={ROLES.map((r) => ({ value: r, label: ROLE_NAME[r] }))} />
        </Field>
        {role !== 'organizer' && (
          <Field label="Team">
            <Select value={teamId} onChange={(e) => setTeamId(e.target.value)}>
              <option value="">No team</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <Field label="Max uses" hint="Empty = unlimited." error={errors.max_uses ? 'Use a whole number above 0' : null}>
          <Input type="number" min={1} step={1} value={maxUses} onChange={(e) => setMaxUses(e.target.value)} placeholder="Unlimited" className="max-w-40" />
        </Field>
        {!invite && (
          <Field label="Code" hint="Empty = we generate one like ECHO-7K2Q." error={errors.code ? '4 to 20 characters' : null}>
            <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Generate for me" maxLength={20} className="font-mono uppercase" />
          </Field>
        )}
      </form>
    </Dialog>
  );
}
