import { z } from 'zod';
import { POI_KINDS } from '../types/enums';

const relative = z.number().min(0).max(1);

/** Create (no id) or update (with id) a point of interest. */
export const poiInputSchema = z.object({
  id: z.string().optional(),
  event_id: z.string(),
  name: z.string().trim().min(1, 'Name the point').max(80),
  kind: z.enum(POI_KINDS),
  description: z.string().max(500).nullable().optional(),
  x: relative,
  y: relative,
  zone_id: z.string().nullable().optional(),
  /** Crew posts are usually not public. */
  is_public: z.boolean().default(true),
});
export type PoiInput = z.input<typeof poiInputSchema>;
