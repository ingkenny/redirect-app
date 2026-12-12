import type { TaskPriority, TaskStatus } from '@redirect/shared';
import type { Tone } from '@/theme';

/** 95 -> "1h 35m", 40 -> "40 min". */
export function formatDuration(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest === 0 ? `${h}h` : `${h}h ${String(rest).padStart(2, '0')}m`;
}

export const taskStatusLabel: Record<TaskStatus, string> = {
  todo: 'To do',
  in_progress: 'In progress',
  done: 'Done',
};

export const taskStatusTone: Record<TaskStatus, Tone> = {
  todo: 'neutral',
  in_progress: 'info',
  done: 'success',
};

export const taskPriorityTone: Record<TaskPriority, Tone> = {
  low: 'neutral',
  normal: 'info',
  high: 'warning',
};

const PRIORITY_RANK: Record<TaskPriority, number> = { high: 0, normal: 1, low: 2 };

/** High priority first, then earliest due date. */
export function compareTasks(
  a: { priority: TaskPriority; due_at: string | null },
  b: { priority: TaskPriority; due_at: string | null },
): number {
  const byPriority = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
  if (byPriority !== 0) return byPriority;
  if (a.due_at && b.due_at) return a.due_at.localeCompare(b.due_at);
  return a.due_at ? -1 : b.due_at ? 1 : 0;
}
