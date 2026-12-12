'use client';
import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  taskInputSchema,
  type CrewMember,
  type Poi,
  type Shift,
  type Task,
  type TaskInput,
  type TaskPriority,
  type TaskStatus,
  type Team,
} from '@redirect/shared';
import { fieldErrors } from '@/lib/crud';
import { clock, fromLocalInput, toLocalInput } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { PRIORITY_META, STATUS_LABEL } from './taskMeta';

type Form = {
  title: string;
  description: string;
  team_id: string;
  assignee_id: string;
  shift_id: string;
  poi_id: string;
  priority: TaskPriority;
  status: TaskStatus;
  due: string;
};

function formFrom(t: Task | null): Form {
  return {
    title: t?.title ?? '',
    description: t?.description ?? '',
    team_id: t?.team_id ?? '',
    assignee_id: t?.assignee_id ?? '',
    shift_id: t?.shift_id ?? '',
    poi_id: t?.poi_id ?? '',
    priority: t?.priority ?? 'normal',
    status: t?.status ?? 'todo',
    due: toLocalInput(t?.due_at),
  };
}

/** Every field of a task: create (task null) or edit. */
export function TaskDialog({
  open,
  eventId,
  task,
  teams,
  members,
  shifts,
  pois,
  saving,
  onSave,
  onDelete,
  onClose,
}: {
  open: boolean;
  eventId: string;
  task: Task | null;
  teams: Team[];
  members: CrewMember[];
  shifts: Shift[];
  pois: Poi[];
  saving: boolean;
  onSave: (input: TaskInput) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState<Form>(formFrom(task));
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setForm(formFrom(task));
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, task?.id]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  // Picking a person sets their team when none is chosen yet.
  function pickAssignee(id: string) {
    const m = members.find((x) => x.profile.id === id);
    setForm((f) => ({ ...f, assignee_id: id, team_id: f.team_id || m?.membership.team_id || '' }));
  }

  function submit() {
    const input: TaskInput = {
      ...(task ? { id: task.id } : {}),
      event_id: eventId,
      title: form.title,
      description: form.description.trim() || null,
      team_id: form.team_id || null,
      assignee_id: form.assignee_id || null,
      shift_id: form.shift_id || null,
      poi_id: form.poi_id || null,
      priority: form.priority,
      status: form.status,
      due_at: form.due ? fromLocalInput(form.due) : null,
    };
    const parsed = taskInputSchema.safeParse(input);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error.issues));
    onSave(input);
  }

  const people = members
    .filter((m) => m.membership.role !== 'organizer')
    .sort((a, b) => Number(b.membership.team_id === form.team_id) - Number(a.membership.team_id === form.team_id) || a.profile.display_name.localeCompare(b.profile.display_name));
  const teamShifts = shifts.filter((s) => !form.team_id || s.team_id === form.team_id).sort((a, b) => a.starts_at.localeCompare(b.starts_at));

  return (
    <Dialog
      open={open}
      onClose={onClose}
      variant="side"
      title={task ? 'Edit task' : 'New task'}
      footer={
        <>
          {onDelete && (
            <Button variant="danger" size="sm" className="mr-auto" onClick={onDelete}>
              <Trash2 className="size-3.5" /> Delete
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" loading={saving} onClick={submit}>
            {task ? 'Save task' : 'Create task'}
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
        <Field label="Task" error={errors.title}>
          <Input autoFocus value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Refill the water point" maxLength={120} />
        </Field>
        <Field label="Details" hint="Optional. The crew sees it on the task screen.">
          <Textarea rows={3} value={form.description} onChange={(e) => set('description', e.target.value)} maxLength={1000} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Team">
            <Select value={form.team_id} onChange={(e) => set('team_id', e.target.value)}>
              <option value="">No team</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Assignee">
            <Select value={form.assignee_id} onChange={(e) => pickAssignee(e.target.value)}>
              <option value="">Nobody yet</option>
              {people.map((m) => (
                <option key={m.profile.id} value={m.profile.id}>
                  {m.profile.display_name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Shift">
            <Select value={form.shift_id} onChange={(e) => set('shift_id', e.target.value)}>
              <option value="">No shift</option>
              {teamShifts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} · {clock(s.starts_at)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Place on the map">
            <Select value={form.poi_id} onChange={(e) => set('poi_id', e.target.value)}>
              <option value="">No place</option>
              {[...pois]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </Select>
          </Field>
          <Field label="Due">
            <Input type="datetime-local" value={form.due} onChange={(e) => set('due', e.target.value)} />
          </Field>
        </div>
        <Field label="Priority" group>
          <Segmented
            value={form.priority}
            onChange={(v) => set('priority', v)}
            options={[...TASK_PRIORITIES].reverse().map((p) => ({ value: p, label: PRIORITY_META[p].label, color: PRIORITY_META[p].color }))}
          />
        </Field>
        <Field label="Status" group>
          <Segmented value={form.status} onChange={(v) => set('status', v)} options={TASK_STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }))} />
        </Field>
      </form>
    </Dialog>
  );
}
