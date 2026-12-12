'use client';
import { MapPin, Pencil } from 'lucide-react';
import { TASK_STATUSES, type CrewMember, type Poi, type Task, type TaskStatus, type Team } from '@redirect/shared';
import { clock } from '@/lib/format';
import { Badge, Dot } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { PRIORITY_META, STATUS_LABEL } from './taskMeta';

const STATUS_COLOR: Record<TaskStatus, string> = { todo: '#A99BD1', in_progress: '#FFC53D', done: '#39FF14' };

/** Tasks with status and assignee editable right in the row. */
export function TaskTable({
  tasks,
  teams,
  members,
  pois,
  now,
  busyId,
  onStatus,
  onAssign,
  onEdit,
}: {
  tasks: Task[];
  teams: Map<string, Team>;
  members: CrewMember[];
  pois: Map<string, Poi>;
  now: number;
  busyId: string | undefined;
  onStatus: (task: Task, status: TaskStatus) => void;
  onAssign: (task: Task, assigneeId: string | null) => void;
  onEdit: (task: Task) => void;
}) {
  const crew = members.filter((m) => m.membership.role !== 'organizer').sort((a, b) => a.profile.display_name.localeCompare(b.profile.display_name));
  return (
    <div className="overflow-x-auto pb-2">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="text-[11px] font-bold tracking-wider text-dim uppercase">
            <th className="pb-2 pl-6 font-bold">Task</th>
            <th className="pb-2 font-bold">Team</th>
            <th className="pb-2 font-bold">Assignee</th>
            <th className="pb-2 font-bold">Due</th>
            <th className="pb-2 font-bold">Status</th>
            <th className="pr-6 pb-2" />
          </tr>
        </thead>
        <tbody>
          {tasks.map((t) => {
            const team = t.team_id ? teams.get(t.team_id) : undefined;
            const place = t.poi_id ? pois.get(t.poi_id) : undefined;
            const overdue = t.due_at && t.status !== 'done' && Date.parse(t.due_at) < now;
            const p = PRIORITY_META[t.priority];
            // Team members first in the picker.
            const people = [...crew].sort((a, b) => Number(b.membership.team_id === t.team_id) - Number(a.membership.team_id === t.team_id));
            return (
              <tr key={t.id} className={`border-t border-line/40 ${t.status === 'done' ? 'opacity-55' : ''}`}>
                <td className="py-3 pr-4 pl-6 align-middle">
                  <div className="flex items-start gap-3">
                    <span className="mt-1.5 h-8 w-1 shrink-0 rounded-full" style={{ background: p.color }} title={`${p.label} priority`} />
                    <div className="min-w-0">
                      <p className={`font-semibold text-ink ${t.status === 'done' ? 'line-through' : ''}`}>{t.title}</p>
                      <p className="flex flex-wrap items-center gap-x-2 text-xs text-dim">
                        {t.priority === 'high' && <Badge tone="bad">High</Badge>}
                        {place && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="size-3" /> {place.name.replace(/^Post:\s*/, '')}
                          </span>
                        )}
                        {t.description && <span className="max-w-md truncate">{t.description}</span>}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="py-3 pr-4 align-middle whitespace-nowrap">
                  {team ? (
                    <span className="inline-flex items-center gap-2 text-muted">
                      <Dot color={team.color} /> {team.name}
                    </span>
                  ) : (
                    <span className="text-dim">—</span>
                  )}
                </td>
                <td className="py-3 pr-4 align-middle">
                  <Select
                    aria-label={`Assignee for ${t.title}`}
                    value={t.assignee_id ?? ''}
                    disabled={busyId === t.id}
                    onChange={(e) => onAssign(t, e.target.value || null)}
                    className={`h-8 min-w-40 text-xs ${t.assignee_id ? '' : 'text-warn'}`}
                  >
                    <option value="">Unassigned</option>
                    {people.map((m) => (
                      <option key={m.profile.id} value={m.profile.id}>
                        {m.profile.display_name}
                      </option>
                    ))}
                  </Select>
                </td>
                <td className="py-3 pr-4 align-middle whitespace-nowrap">
                  {t.due_at ? <span className={overdue ? 'font-bold text-bad' : 'text-muted'}>{overdue ? `Late · ${clock(t.due_at)}` : clock(t.due_at)}</span> : <span className="text-dim">—</span>}
                </td>
                <td className="py-3 pr-4 align-middle">
                  <Segmented
                    size="sm"
                    label={`Status of ${t.title}`}
                    value={t.status}
                    disabled={busyId === t.id}
                    onChange={(s) => onStatus(t, s)}
                    options={TASK_STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s], color: STATUS_COLOR[s] }))}
                  />
                </td>
                <td className="py-3 pr-6 text-right align-middle">
                  <Button size="sm" variant="ghost" aria-label={`Edit ${t.title}`} onClick={() => onEdit(t)}>
                    <Pencil className="size-3.5" />
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
