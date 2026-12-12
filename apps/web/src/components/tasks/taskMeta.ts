import type { Task, TaskInput, TaskPriority, TaskStatus } from '@redirect/shared';
import type { Tone } from '@/lib/format';

export const STATUS_LABEL: Record<TaskStatus, string> = { todo: 'To do', in_progress: 'In progress', done: 'Done' };
export const PRIORITY_META: Record<TaskPriority, { label: string; tone: Tone; color: string; rank: number }> = {
  high: { label: 'High', tone: 'bad', color: '#FF5A6E', rank: 0 },
  normal: { label: 'Normal', tone: 'info', color: '#1EC8FF', rank: 1 },
  low: { label: 'Low', tone: 'neutral', color: '#A99BD1', rank: 2 },
};

/** Every field of a task as an upsert input (upsert replaces the whole row), with changes on top. */
export function taskInput(t: Task, patch: Partial<TaskInput> = {}): TaskInput {
  return {
    id: t.id,
    event_id: t.event_id,
    shift_id: t.shift_id,
    team_id: t.team_id,
    assignee_id: t.assignee_id,
    title: t.title,
    description: t.description,
    poi_id: t.poi_id,
    status: t.status,
    priority: t.priority,
    due_at: t.due_at,
    ...patch,
  };
}
