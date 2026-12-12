import { z } from 'zod';
import { TASK_PRIORITIES, TASK_STATUSES } from '../types/enums';

export const taskInputSchema = z.object({
  id: z.string().optional(),
  event_id: z.string(),
  shift_id: z.string().nullable().optional(),
  team_id: z.string().nullable().optional(),
  assignee_id: z.string().nullable().optional(),
  title: z.string().trim().min(1, 'Name the task').max(120),
  description: z.string().max(1000).nullable().optional(),
  poi_id: z.string().nullable().optional(),
  status: z.enum(TASK_STATUSES).default('todo'),
  priority: z.enum(TASK_PRIORITIES).default('normal'),
  due_at: z.iso.datetime({ offset: true }).nullable().optional(),
});
export type TaskInput = z.input<typeof taskInputSchema>;
