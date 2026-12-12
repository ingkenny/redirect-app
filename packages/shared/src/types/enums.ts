// Every enum is a readonly array plus a derived union type, so the same list
// can drive TypeScript types, zod schemas (z.enum(ROLES)) and UI pickers.

/** 'seller' runs one or more activation stands (activations.seller_id) and their offers. */
export const ROLES = ['organizer', 'lead', 'staff', 'volunteer', 'seller'] as const;
export type Role = (typeof ROLES)[number];

export const POI_KINDS = [
  'stage',
  'food',
  'wc',
  'water',
  'medic',
  'activation',
  'info',
  'entrance',
  'exit',
  'post',
] as const;
export type PoiKind = (typeof POI_KINDS)[number];

export const ZONE_KINDS = ['stage', 'food', 'activation', 'camping', 'backstage', 'entrance', 'beach', 'general'] as const;
export type ZoneKind = (typeof ZONE_KINDS)[number];

export const TASK_STATUSES = ['todo', 'in_progress', 'done'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ['low', 'normal', 'high'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const ALERT_PRIORITIES = ['info', 'warning', 'critical'] as const;
export type AlertPriority = (typeof ALERT_PRIORITIES)[number];

export const INCIDENT_CATEGORIES = [
  'medical',
  'security',
  'crowd',
  'technical',
  'lost_found',
  'cleanliness',
  'other',
] as const;
export type IncidentCategory = (typeof INCIDENT_CATEGORIES)[number];

export const INCIDENT_SEVERITIES = ['low', 'medium', 'high', 'critical'] as const;
export type IncidentSeverity = (typeof INCIDENT_SEVERITIES)[number];

export const INCIDENT_STATUSES = ['open', 'ack', 'resolved'] as const;
export type IncidentStatus = (typeof INCIDENT_STATUSES)[number];

export const PERFORMANCE_STATUSES = ['scheduled', 'delayed', 'live', 'done'] as const;
export type PerformanceStatus = (typeof PERFORMANCE_STATUSES)[number];

export const QUEUE_LEVELS = ['low', 'medium', 'high'] as const;
export type QueueLevel = (typeof QUEUE_LEVELS)[number];

export const EVENT_PHASES = ['setup', 'live', 'exit', 'cleanup', 'ended'] as const;
export type EventPhase = (typeof EVENT_PHASES)[number];

/** Setup zones (before the festival) work exactly like cleanup zones (after it). */
export const CLEANUP_KINDS = ['setup', 'cleanup'] as const;
export type CleanupKind = (typeof CLEANUP_KINDS)[number];

export const CLEANUP_STATUSES = ['todo', 'in_progress', 'done', 'verified'] as const;
export type CleanupStatus = (typeof CLEANUP_STATUSES)[number];

export const CLEANUP_PHOTO_KINDS = ['before', 'after'] as const;
export type CleanupPhotoKind = (typeof CLEANUP_PHOTO_KINDS)[number];

export const RECAP_STATUSES = ['draft', 'published'] as const;
export type RecapStatus = (typeof RECAP_STATUSES)[number];

export const DEPARTURE_STATUSES = ['on_time', 'delayed', 'cancelled'] as const;
export type DepartureStatus = (typeof DEPARTURE_STATUSES)[number];

/** Who an info page or contact is for. */
export const INFO_AUDIENCES = ['crew', 'public'] as const;
export type InfoAudience = (typeof INFO_AUDIENCES)[number];

/** Which side of the app is talking to the AI assistant. */
export const ASSISTANT_MODES = ['fan', 'crew'] as const;
export type AssistantMode = (typeof ASSISTANT_MODES)[number];
