'use client';
import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ListChecks, MapPin } from 'lucide-react';
import { TASK_STATUSES, type Task, type TaskStatus, type TeamMemberStatus } from '@redirect/shared';
import { api } from '@/lib/api';
import { useMyTasks, useTeamStatus, useTeamTasks } from '@/lib/crew';
import { useEvent } from '@/lib/event-context';
import { clock, errorMessage } from '@/lib/format';
import { keys } from '@/lib/keys';
import { usePois } from '@/lib/queries';
import { useNow } from '@/lib/use-now';
import { PRIORITY_META, STATUS_LABEL } from '@/components/tasks/taskMeta';
import { Badge, Dot } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { Select } from '@/components/ui/Field';
import { PageHeader } from '@/components/ui/PageHeader';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState, QueryState } from '@/components/ui/States';

const STATUS_COLOR: Record<TaskStatus, string> = { todo: '#A99BD1', in_progress: '#FFC53D', done: '#39FF14' };
const STATUS_OPTIONS = TASK_STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s], color: STATUS_COLOR[s] }));

type View = 'mine' | 'team';

export default function CrewTasksPage() {
  const { event, membership } = useEvent();
  const qc = useQueryClient();
  const isLead = membership.role === 'lead' && !!membership.team_id;
  const [view, setView] = useState<View>('mine');
  const teamView = isLead && view === 'team';

  const mineQ = useMyTasks();
  const teamQ = useTeamTasks(membership.team_id, isLead);
  const statusQ = useTeamStatus(membership.team_id, isLead);
  const query = teamView ? teamQ : mineQ;

  // Write the changed task into both lists so the row updates at once.
  const patchCaches = (task: Task) => {
    const put = (list: Task[] | undefined) => list?.map((t) => (t.id === task.id ? task : t));
    qc.setQueryData<Task[]>(keys.myTasks(event.id), (old) => {
      if (!old) return old;
      if (task.assignee_id !== membership.user_id) return old.filter((t) => t.id !== task.id);
      return old.some((t) => t.id === task.id) ? put(old) : [...old, task];
    });
    if (membership.team_id) qc.setQueryData<Task[]>(keys.teamTasks(membership.team_id), put);
  };

  const status = useMutation({
    mutationFn: ({ id, s }: { id: string; s: TaskStatus }) => api.crew.updateTaskStatus(id, s),
    onSuccess: (t) => {
      patchCaches(t);
      if (t.status === 'done') toast.success(`“${t.title}” done.`);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const reassign = useMutation({
    mutationFn: ({ id, to }: { id: string; to: string | null }) => api.crew.reassignTask(id, to),
    onSuccess: (t) => {
      patchCaches(t);
      qc.invalidateQueries({ queryKey: keys.teamStatus(membership.team_id ?? '') });
      toast.success(t.assignee_id ? 'Task reassigned.' : 'Task unassigned.');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const busyId = status.isPending ? status.variables?.id : reassign.isPending ? reassign.variables?.id : undefined;

  return (
    <div>
      <PageHeader
        eyebrow={isLead ? 'Team lead' : 'Staff'}
        title="Tasks"
        subtitle={teamView ? 'Every task of your team. Reassign when someone is overloaded.' : 'Your tasks. Updates from the organizers appear on their own.'}
        actions={
          isLead && (
            <Segmented
              label="Which tasks"
              value={view}
              onChange={setView}
              options={[
                { value: 'mine', label: 'Mine' },
                { value: 'team', label: statusQ.data ? `Team · ${statusQ.data.team.name}` : 'Team' },
              ]}
            />
          )
        }
      />
      <QueryState query={query} loadingLabel="Loading tasks…">
        {(tasks) => (
          <TaskBoard
            tasks={tasks}
            members={teamView ? (statusQ.data?.members ?? []) : null}
            busyId={busyId}
            onStatus={(t, s) => status.mutate({ id: t.id, s })}
            onAssign={(t, to) => reassign.mutate({ id: t.id, to })}
          />
        )}
      </QueryState>
    </div>
  );
}

function TaskBoard({
  tasks,
  members,
  busyId,
  onStatus,
  onAssign,
}: {
  tasks: Task[];
  /** Team members to reassign to; null hides the assignee column (own tasks). */
  members: TeamMemberStatus[] | null;
  busyId: string | undefined;
  onStatus: (t: Task, s: TaskStatus) => void;
  onAssign: (t: Task, to: string | null) => void;
}) {
  const now = useNow(30_000);
  const poisQ = usePois();
  const pois = useMemo(() => new Map((poisQ.data ?? []).map((p) => [p.id, p])), [poisQ.data]);

  if (!tasks.length) {
    return (
      <Card className="p-6">
        <EmptyState title="No tasks yet" icon={<ListChecks className="size-8" />}>
          New tasks show up here within a few seconds.
        </EmptyState>
      </Card>
    );
  }

  const sorted = [...tasks].sort(
    (a, b) => PRIORITY_META[a.priority].rank - PRIORITY_META[b.priority].rank || (a.due_at ?? '~').localeCompare(b.due_at ?? '~'),
  );

  return (
    <div className="grid gap-6 xl:grid-cols-3">
      {TASK_STATUSES.map((s) => {
        const col = sorted.filter((t) => t.status === s);
        return (
          <Card key={s} className="h-fit">
            <CardHeader title={STATUS_LABEL[s]} subtitle={`${col.length} task${col.length === 1 ? '' : 's'}`} />
            <ul className="space-y-3 px-4 pb-5">
              {col.map((t) => {
                const poi = t.poi_id ? pois.get(t.poi_id) : undefined;
                const overdue = !!t.due_at && t.status !== 'done' && new Date(t.due_at).getTime() < now;
                return (
                  <li
                    key={t.id}
                    className={`space-y-3 rounded-2xl bg-night/60 p-4 ring-1 ring-line/50 transition-opacity ${busyId === t.id ? 'opacity-60' : ''}`}
                  >
                    <div className="flex items-start gap-2">
                      <Dot color={PRIORITY_META[t.priority].color} className="mt-1.5" />
                      <div className="min-w-0 flex-1">
                        <p className={`font-semibold ${t.status === 'done' ? 'text-dim line-through' : 'text-ink'}`}>{t.title}</p>
                        {t.description && <p className="mt-0.5 text-sm text-muted">{t.description}</p>}
                      </div>
                      {t.priority === 'high' && <Badge tone="bad">High</Badge>}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-dim">
                      {poi && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="size-3.5" aria-hidden />
                          {poi.name}
                        </span>
                      )}
                      {t.due_at && <span className={`tabular-nums ${overdue ? 'font-bold text-bad' : ''}`}>{overdue ? 'Overdue · ' : 'Due '}{clock(t.due_at)}</span>}
                    </div>
                    <Segmented
                      size="sm"
                      label={`Status of ${t.title}`}
                      value={t.status}
                      options={STATUS_OPTIONS}
                      disabled={busyId === t.id}
                      onChange={(next) => next !== t.status && onStatus(t, next)}
                    />
                    {members && (
                      <Select
                        aria-label={`Assignee of ${t.title}`}
                        value={t.assignee_id ?? ''}
                        disabled={busyId === t.id}
                        onChange={(e) => onAssign(t, e.target.value || null)}
                        className="h-9 text-sm"
                      >
                        <option value="">Unassigned</option>
                        {members.map((m) => (
                          <option key={m.profile.id} value={m.profile.id}>
                            {m.profile.display_name} · {m.open_tasks} open{m.checked_in ? '' : ' · not checked in'}
                          </option>
                        ))}
                      </Select>
                    )}
                  </li>
                );
              })}
              {!col.length && <li className="px-2 text-sm text-dim">Nothing here.</li>}
            </ul>
          </Card>
        );
      })}
    </div>
  );
}
