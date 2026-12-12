import { z } from 'zod';

export const shiftInputSchema = z
  .object({
    id: z.string().optional(),
    event_id: z.string(),
    team_id: z.string(),
    post_poi_id: z.string().nullable().optional(),
    title: z.string().trim().min(1, 'Name the shift').max(80),
    starts_at: z.iso.datetime({ offset: true }),
    ends_at: z.iso.datetime({ offset: true }),
  })
  .refine((s) => new Date(s.ends_at) > new Date(s.starts_at), {
    message: 'The shift must end after it starts',
    path: ['ends_at'],
  });
export type ShiftInput = z.input<typeof shiftInputSchema>;

export const shiftAssignmentInputSchema = z.object({
  shift_id: z.string(),
  user_id: z.string(),
});
export type ShiftAssignmentInput = z.input<typeof shiftAssignmentInputSchema>;
