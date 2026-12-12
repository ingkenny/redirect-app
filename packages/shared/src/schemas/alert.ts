import { z } from 'zod';
import { ALERT_PRIORITIES, ROLES } from '../types/enums';

export const alertAudienceSchema = z.object({
  roles: z.array(z.enum(ROLES)).optional(),
  team_ids: z.array(z.string()).optional(),
  zone_ids: z.array(z.string()).optional(),
  is_public: z.boolean().optional(),
});

export const alertInputSchema = z.object({
  title: z.string().trim().min(1, 'Add a title').max(80),
  body: z.string().trim().min(1, 'Add a message').max(500),
  priority: z.enum(ALERT_PRIORITIES).default('info'),
  /** Empty audience = the whole crew (not the public). */
  audience: alertAudienceSchema.default({}),
});
export type AlertInput = z.input<typeof alertInputSchema>;
