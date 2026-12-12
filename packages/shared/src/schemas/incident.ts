import { z } from 'zod';
import { INCIDENT_CATEGORIES, INCIDENT_SEVERITIES, INCIDENT_STATUSES } from '../types/enums';

const relative = z.number().min(0).max(1);

/** What a crew member fills in when reporting. The photo is passed separately. */
export const incidentInputSchema = z.object({
  category: z.enum(INCIDENT_CATEGORIES),
  description: z.string().trim().min(3, 'Describe what happened').max(1000),
  x: relative.nullable().optional(),
  y: relative.nullable().optional(),
});
export type IncidentInput = z.input<typeof incidentInputSchema>;

/** What leads and organizers can change. */
export const incidentUpdateSchema = z.object({
  category: z.enum(INCIDENT_CATEGORIES).optional(),
  severity: z.enum(INCIDENT_SEVERITIES).nullable().optional(),
  status: z.enum(INCIDENT_STATUSES).optional(),
  assigned_team_id: z.string().nullable().optional(),
});
export type IncidentUpdate = z.input<typeof incidentUpdateSchema>;

/** Shape the AI triage must return (validated in the triage-incident function). */
export const aiSuggestionSchema = z.object({
  severity: z.enum(INCIDENT_SEVERITIES),
  category: z.enum(INCIDENT_CATEGORIES),
  team_id: z.string().nullable(),
  reasoning: z.string().max(500),
});
