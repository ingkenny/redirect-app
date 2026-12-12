import { z } from 'zod';
import { DEPARTURE_STATUSES } from '../types/enums';

/**
 * Organizer changes a shuttle departure. Rules (same in mock and real):
 * delay_min alone sets status to 'delayed' (> 0) or 'on_time' (0);
 * 'on_time' alone clears the delay; 'delayed' or 'cancelled' alone keep it.
 */
export const departureUpdateSchema = z
  .object({
    delay_min: z.number().int().min(0).max(180).optional(),
    status: z.enum(DEPARTURE_STATUSES).optional(),
  })
  .refine((d) => d.delay_min !== undefined || d.status !== undefined, 'Change the delay or the status');
export type DepartureUpdate = z.input<typeof departureUpdateSchema>;

/** The columns to write for a departure update, after the rules above. */
export function departurePatch(input: z.output<typeof departureUpdateSchema>): {
  delay_min?: number;
  status?: (typeof DEPARTURE_STATUSES)[number];
} {
  const status = input.status ?? (input.delay_min! > 0 ? 'delayed' : 'on_time');
  const delay_min = input.delay_min ?? (status === 'on_time' ? 0 : undefined);
  return delay_min === undefined ? { status } : { status, delay_min };
}
