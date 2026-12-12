'use client';
import { useEffect, useState } from 'react';
import { Trash2, UserMinus, UserPlus } from 'lucide-react';
import { shiftInputSchema, type CrewMember, type Poi, type Shift, type ShiftAssignment, type ShiftAssignmentInput, type ShiftInput, type Team } from '@redirect/shared';
import { fieldErrors } from '@/lib/crud';
import { ROLE_NAME } from '@/lib/alerts';
import { fromLocalInput, timeAgo, toLocalInput } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Input, Select } from '@/components/ui/Field';
import { Initials } from '@/components/ui/Initials';

export type ShiftDraft = { team_id: string; post_poi_id: string | null; starts_at: string; ends_at: string };

type Form = { title: string; team_id: string; post_poi_id: string; starts: string; ends: string };

/**
 * Side panel for one shift: its details (title, team, post, times) and who works it.
 * `shift` null = planning a new one from `draft`; people can be added once it is saved.
 */
export function AssignmentDialog({
  open,
  eventId,
  shift,
  draft,
  teams,
  posts,
  members,
  assignments,
  saving,
  busyUserId,
  onSave,
  onDelete,
  onAssign,
  onUnassign,
  onClose,
}: {
  open: boolean;
  eventId: string;
  shift: Shift | null;
  draft: ShiftDraft | null;
  teams: Team[];
  posts: Poi[];
  members: CrewMember[];
  assignments: ShiftAssignment[];
  saving: boolean;
  busyUserId: string | null;
  onSave: (input: ShiftInput) => void;
  onDelete: () => void;
  onAssign: (input: ShiftAssignmentInput) => void;
  onUnassign: (input: ShiftAssignmentInput) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState<Form>({ title: '', team_id: '', post_poi_id: '', starts: '', ends: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pick, setPick] = useState('');

  useEffect(() => {
    if (!open) return;
    const src = shift ?? draft;
    setForm({
      title: shift?.title ?? '',
      team_id: src?.team_id ?? teams[0]?.id ?? '',
      post_poi_id: src?.post_poi_id ?? '',
      starts: toLocalInput(src?.starts_at),
      ends: toLocalInput(src?.ends_at),
    });
    setErrors({});
    setPick('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, shift?.id, draft]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  function submit() {
    const input: ShiftInput = {
      ...(shift ? { id: shift.id } : {}),
      event_id: eventId,
      team_id: form.team_id,
      post_poi_id: form.post_poi_id || null,
      title: form.title,
      starts_at: form.starts ? fromLocalInput(form.starts) : '',
      ends_at: form.ends ? fromLocalInput(form.ends) : '',
    };
    const parsed = shiftInputSchema.safeParse(input);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error.issues));
    setErrors({});
    onSave(input);
  }

  const people = shift ? assignments.filter((a) => a.shift_id === shift.id) : [];
  const assigned = new Set(people.map((a) => a.user_id));
  const memberById = new Map(members.map((m) => [m.profile.id, m]));
  // Same team first: they are the people who should work this post.
  const candidates = members
    .filter((m) => m.membership.role !== 'organizer' && !assigned.has(m.profile.id))
    .sort((a, b) => Number(b.membership.team_id === form.team_id) - Number(a.membership.team_id === form.team_id) || a.profile.display_name.localeCompare(b.profile.display_name));
  const teamColor = teams.find((t) => t.id === form.team_id)?.color ?? '#A99BD1';

  return (
    <Dialog
      open={open}
      onClose={onClose}
      variant="side"
      title={shift ? shift.title : 'New shift'}
      description={shift ? 'Edit the shift and choose who works it.' : 'Plan the shift, save it, then add people.'}
      footer={
        <>
          {shift && (
            <Button variant="danger" size="sm" className="mr-auto" onClick={onDelete}>
              <Trash2 className="size-3.5" /> Delete shift
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button variant="primary" loading={saving} onClick={submit}>
            {shift ? 'Save shift' : 'Create shift'}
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
        <Field label="Title" error={errors.title}>
          <Input autoFocus={!shift} value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Gate security, evening" maxLength={80} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Team" error={errors.team_id ? 'Pick a team' : null}>
            <Select value={form.team_id} onChange={(e) => set('team_id', e.target.value)}>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Post">
            <Select value={form.post_poi_id} onChange={(e) => set('post_poi_id', e.target.value)}>
              <option value="">No post</option>
              {posts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name.replace(/^Post:\s*/, '')}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Starts" error={errors.starts_at ? 'Pick a start time' : null}>
            <Input type="datetime-local" value={form.starts} onChange={(e) => set('starts', e.target.value)} />
          </Field>
          <Field label="Ends" error={errors.ends_at}>
            <Input type="datetime-local" value={form.ends} onChange={(e) => set('ends', e.target.value)} />
          </Field>
        </div>
      </form>

      {shift && (
        <section className="mt-6 border-t border-line/60 pt-5">
          <h3 className="tri font-display mb-3 text-xl">People · {people.length}</h3>
          {people.length ? (
            <ul className="space-y-1.5">
              {people.map((a) => {
                const m = memberById.get(a.user_id);
                const name = m?.profile.display_name ?? 'Someone';
                const status = a.checked_out_at ? (
                  <Badge>Checked out {timeAgo(a.checked_out_at)}</Badge>
                ) : a.checked_in_at ? (
                  <Badge tone="ok">In · {timeAgo(a.checked_in_at)}</Badge>
                ) : (
                  <Badge tone="warn">Not checked in</Badge>
                );
                return (
                  <li key={a.user_id} className="flex items-center gap-3 rounded-2xl bg-night/50 px-3 py-2">
                    <Initials name={name} color={teamColor} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{name}</p>
                      <p className="text-xs text-dim">{m ? ROLE_NAME[m.membership.role] : ''}</p>
                    </div>
                    {status}
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Remove ${name}`}
                      disabled={busyUserId === a.user_id}
                      onClick={() => onUnassign({ shift_id: shift.id, user_id: a.user_id })}
                      className="hover:text-bad"
                    >
                      <UserMinus className="size-4" />
                    </Button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="rounded-2xl border border-dashed border-bad/50 px-4 py-3 text-sm text-bad">Nobody on this shift yet. The post stays uncovered.</p>
          )}
          <div className="mt-4 flex gap-2">
            <Select value={pick} onChange={(e) => setPick(e.target.value)} className="flex-1">
              <option value="">Add someone…</option>
              {candidates.map((m) => (
                <option key={m.profile.id} value={m.profile.id}>
                  {m.profile.display_name} · {ROLE_NAME[m.membership.role]}
                  {m.membership.team_id === form.team_id ? '' : ' (other team)'}
                </option>
              ))}
            </Select>
            <Button
              variant="primary"
              disabled={!pick || busyUserId === pick}
              onClick={() => {
                onAssign({ shift_id: shift.id, user_id: pick });
                setPick('');
              }}
            >
              <UserPlus className="size-4" /> Add
            </Button>
          </div>
        </section>
      )}
    </Dialog>
  );
}
