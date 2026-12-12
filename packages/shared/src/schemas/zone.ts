import { z } from 'zod';
import { QUEUE_LEVELS, ZONE_KINDS } from '../types/enums';

export const pointSchema = z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) });

export const zoneInputSchema = z.object({
  id: z.string().optional(),
  event_id: z.string(),
  name: z.string().trim().min(1, 'Name the zone').max(80),
  kind: z.enum(ZONE_KINDS).default('general'),
  polygon: z.array(pointSchema).min(3, 'A zone needs at least 3 points'),
  color: z.string().default('#6A2BD9'),
  area_weight: z.number().positive().default(1),
});
export type ZoneInput = z.input<typeof zoneInputSchema>;

/** Organizer or lead sets how crowded a zone is. */
export const zoneCrowdInputSchema = z.object({ level: z.enum(QUEUE_LEVELS) });
export type ZoneCrowdInput = z.input<typeof zoneCrowdInputSchema>;
