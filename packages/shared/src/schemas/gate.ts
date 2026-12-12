import { z } from 'zod';
import { QUEUE_LEVELS } from '../types/enums';

/** What the staff at an exit (or an organizer) can change. Send only what changed. */
export const gateStatusInputSchema = z.object({
  is_open: z.boolean().optional(),
  queue_level: z.enum(QUEUE_LEVELS).optional(),
  wait_min: z.number().int().min(0).max(180).optional(),
});
export type GateStatusInput = z.input<typeof gateStatusInputSchema>;
