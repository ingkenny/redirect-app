import { z } from 'zod';
import { CLEANUP_KINDS } from '../types/enums';

export const checklistItemSchema = z.object({
  id: z.string(),
  label: z.string().trim().min(1).max(80),
});

export const cleanupZoneInputSchema = z.object({
  id: z.string().optional(),
  event_id: z.string(),
  zone_id: z.string(),
  kind: z.enum(CLEANUP_KINDS).default('cleanup'),
  required_volunteers: z.number().int().min(0).max(100),
  checklist: z.array(checklistItemSchema).default([]),
});
export type CleanupZoneInput = z.input<typeof cleanupZoneInputSchema>;

export const cleanupAssignmentInputSchema = z.object({
  id: z.string().optional(),
  cleanup_zone_id: z.string(),
  user_id: z.string(),
});
export type CleanupAssignmentInput = z.input<typeof cleanupAssignmentInputSchema>;

/** checklist item id -> checked */
export const checklistStateSchema = z.record(z.string(), z.boolean());

/** Shape the AI cleanup planner must return. */
export const cleanupPlanSchema = z.object({
  zones: z.array(
    z.object({
      cleanup_zone_id: z.string(),
      volunteers: z.number().int().min(0),
      reasoning: z.string().max(300),
    }),
  ),
});
