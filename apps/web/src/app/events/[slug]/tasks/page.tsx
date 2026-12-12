'use client';
import { useState } from 'react';
import { ListChecks, Plus, Search } from 'lucide-react';
import { TASK_PRIORITIES, TASK_STATUSES, type Task, type TaskPriority, type TaskStatus } from '@redirect/shared';
import { api } from '@/lib/api';
import { useCrud } from '@/lib/crud';
import { useEvent } from '@/lib/event-context';
import { keys } from '@/lib/keys';
import { useNow } from '@/lib/use-now';
import { byId, useMembers, usePois, useShifts, useTasks, useTeams } from '@/lib/queries';
import { BigStat } from '@/components/ui/BigStat';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Input, Select, Toggle } from '@/components/ui/Field';
import { PageHeader } from '@/components/ui/PageHeader';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState, QueryState } from '@/components/ui/States';
import { TaskDialog } from '@/components/tasks/TaskDialog';
import { TaskTable } from '@/components/tasks/TaskTable';
import { PRIORITY_META, STATUS_LABEL, taskInput } from '@/components/tasks/taskMeta';

const STATUS_ORDER: Record<TaskStatus, number> = { todo: 0, in_progress: 1, done: 2 };

export default function TasksPage() {
  const { event } = useEvent();
  const now = useNow();
  const tasksQ = useTasks();
  const teamsQ = useTeams();
  const members = useMembers().data ?? [];
  const shifts = useShifts().data ?? [];
  const pois = usePois().data ?? [];
  const teams = byId(teamsQ.data);

  const [status, setStatus] = useState<TaskStatus | 'all' | 'open'>('open');
  const [teamFilter, setTeamFilter] = useState('');
  const [unassigned, setUnassigned] = useState(false);
  const [search, setSearch] = useState('');
  const [quick, setQuick] = useState<{ title: string; team: string; priority: TaskPriority }>({ title: '', team: '', priority: 'normal' });
  const [editing, setEditing] = useState<Task | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);

  const { save, remove } = useCrud(api.admin.tasks, keys.tasks(event.id), {
    saved: (t, input) => (input.id ? `Saved “${t.title}”` : `Task “${t.title}” created`),
    removed: 'Task deleted',
    onSaved: () => setEditing(null),
    onRemoved: () => {
      setDeleting(null);
      setEditing(null);
    },
  });

  const tasks = tasksQ.data ?? [];
  const q = search.trim().toLowerCase();
  const shown = tasks
    .filter(
      (t) =>
        (status === 'all' || (status === 'open' ? t.status !== 'done' : t.status === status)) &&
        (!teamFilter || t.team_id === teamFilter) &&
        (!unassigned || !t.assignee_id) &&
        (!q || t.title.toLowerCase().includes(q) || (t.description ?? '').toLowerCase().includes(q)),
    )
    .sort(
      (a, b) =>
        STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
        PRIORITY_META[a.priority].rank - PRIORITY_META[b.priority].rank ||
        (a.due_at ?? '9').localeCompare(b.due_at ?? '9'),
    );

  const open = tasks.filter((t) => t.status !== 'done');
  const late = open.filter((t) => t.due_at && Date.parse(t.due_at) < now).length;
  const nobody = open.filter((t) => !t.assignee_id).length;

  function addQuick() {
    if (!quick.title.trim()) return;
    save.mutate(
      { event_id: event.id, title: quick.title, team_id: quick.team || null, priority: quick.priority, status: 'todo' },
      { onSuccess: () => setQuick((x) => ({ ...x, title: '' })) },
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Set up"
        title="Tasks"
        subtitle="What the crew has to do. Changes show up on their phones right away."
        actions={
          <>
            <div className="mr-4 flex gap-6 text-right">
              <BigStat value={open.length} label="open" color="#1EC8FF" />
              <BigStat value={nobody} label="unassigned" color={nobody ? '#FFC53D' : '#6B5C99'} />
              <BigStat value={late} label="late" color={late ? '#FF5A6E' : '#6B5C99'} />
            </div>
            <Button variant="primary" onClick={() => setEditing('new')}>
              <Plus className="size-4" /> New task
            </Button>
          </>
        }
      />

      <Card>
        <CardHeader title="Quick add" subtitle="Type and press Enter. Add the details later." />
        <form
          className="flex flex-wrap gap-2 px-6 pb-5"
          onSubmit={(e) => {
            e.preventDefault();
            addQuick();
          }}
        >
          <div className="min-w-64 flex-1">
            <Input value={quick.title} onChange={(e) => setQuick({ ...quick, title: e.target.value })} placeholder="e.g. Empty the bins by the Food Court" maxLength={120} />
          </div>
          <div className="w-44">
          <Select value={quick.team} onChange={(e) => setQuick({ ...quick, team: e.target.value })} aria-label="Team">
            <option value="">No team</option>
            {(teamsQ.data ?? []).map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
          </div>
          <Segmented
            label="Priority"
            value={quick.priority}
            onChange={(p) => setQuick({ ...quick, priority: p })}
            options={[...TASK_PRIORITIES].reverse().map((p) => ({ value: p, label: PRIORITY_META[p].label, color: PRIORITY_META[p].color }))}
          />
          <Button type="submit" variant="primary" disabled={!quick.title.trim()} loading={save.isPending && !editing}>
            <Plus className="size-4" /> Add
          </Button>
        </form>
      </Card>

      <Card>
        <CardHeader
          title="All tasks"
          subtitle={`${shown.length} shown`}
          icon={<ListChecks className="size-4" />}
          action={
            <Segmented
              size="sm"
              value={status}
              onChange={setStatus}
              options={[
                { value: 'open', label: 'Open' },
                ...TASK_STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] })),
                { value: 'all', label: 'All' },
              ]}
            />
          }
        />
        <div className="flex flex-wrap items-center gap-3 px-6 pb-3">
          <div className="relative min-w-56 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-dim" aria-hidden />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tasks" className="pl-9" />
          </div>
          <div className="w-48">
          <Select value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)} aria-label="Filter by team">
            <option value="">Every team</option>
            {(teamsQ.data ?? []).map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
          </div>
          <Toggle checked={unassigned} onChange={setUnassigned} label="Unassigned only" />
        </div>
        <QueryState query={tasksQ} loadingLabel="Loading tasks…">
          {() =>
            shown.length ? (
              <TaskTable
                tasks={shown}
                teams={teams}
                members={members}
                pois={byId(pois)}
                now={now}
                busyId={save.isPending ? save.variables?.id : undefined}
                onStatus={(t, s) => save.mutate(taskInput(t, { status: s }))}
                onAssign={(t, assignee) => save.mutate(taskInput(t, { assignee_id: assignee }))}
                onEdit={setEditing}
              />
            ) : (
              <EmptyState title={tasks.length ? 'No tasks match' : 'No tasks yet'} icon={<ListChecks className="size-7" />}>
                {tasks.length ? 'Change the filters.' : 'Use Quick add above.'}
              </EmptyState>
            )
          }
        </QueryState>
      </Card>

      <TaskDialog
        open={editing !== null}
        eventId={event.id}
        task={editing === 'new' ? null : editing}
        teams={teamsQ.data ?? []}
        members={members}
        shifts={shifts}
        pois={pois}
        saving={save.isPending}
        onSave={(input) => save.mutate(input)}
        onDelete={editing && editing !== 'new' ? () => setDeleting(editing) : undefined}
        onClose={() => setEditing(null)}
      />
      <ConfirmDialog
        open={deleting !== null}
        title="Delete task?"
        description={deleting ? `“${deleting.title}” disappears from the crew app.` : undefined}
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id)}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
