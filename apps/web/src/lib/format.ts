import { formatDistanceToNowStrict } from 'date-fns';
import {
  isRedirectApiError,
  type AlertPriority,
  type CleanupStatus,
  type IncidentSeverity,
  type IncidentStatus,
  type PerformanceStatus,
  type PoiKind,
  type QueueLevel,
  type TaskStatus,
  type ZoneKind,
} from '@redirect/shared';

export function errorMessage(e: unknown): string {
  if (isRedirectApiError(e)) return e.message;
  if (e instanceof Error) return e.message;
  return 'Something went wrong.';
}

export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return '—';
  return `${formatDistanceToNowStrict(new Date(iso))} ago`;
}

export function clock(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

export function dayLabel(day: string): string {
  return new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

/** ISO string -> value for <input type="datetime-local"> (local time). */
export function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** <input type="datetime-local"> value -> ISO string with offset. */
export function fromLocalInput(value: string): string {
  return new Date(value).toISOString();
}

export function titleCase(s: string): string {
  return s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
}

// ---------- Visual meta (labels and colors shared by every page) ----------

export const POI_META: Record<PoiKind, { label: string; color: string; glyph: string }> = {
  stage: { label: 'Stage', color: '#FF2BD6', glyph: '♫' },
  food: { label: 'Food', color: '#FF8A3D', glyph: 'F' },
  wc: { label: 'WC', color: '#A99BD1', glyph: 'WC' },
  water: { label: 'Water', color: '#1EC8FF', glyph: 'W' },
  medic: { label: 'First aid', color: '#FF5A6E', glyph: '+' },
  activation: { label: 'Activation', color: '#FFD23D', glyph: '★' },
  info: { label: 'Info', color: '#4FC3FF', glyph: 'i' },
  entrance: { label: 'Entrance', color: '#2EF59A', glyph: '↘' },
  exit: { label: 'Exit', color: '#39FF14', glyph: '↗' },
  post: { label: 'Crew post', color: '#FFC53D', glyph: 'P' },
};

export const ZONE_KIND_LABEL: Record<ZoneKind, string> = {
  stage: 'Stage area',
  food: 'Food',
  activation: 'Activations',
  camping: 'Camping',
  backstage: 'Backstage',
  entrance: 'Entrance',
  beach: 'Beach',
  general: 'General',
};

export const SWATCHES = ['#FF2BD6', '#1EC8FF', '#FF8A3D', '#39FF14', '#FFD23D', '#6A2BD9', '#2EF59A', '#FF5A6E'];

export type Tone = 'neutral' | 'info' | 'ok' | 'warn' | 'bad' | 'accent';

export const SEVERITY_TONE: Record<IncidentSeverity, Tone> = { low: 'info', medium: 'warn', high: 'bad', critical: 'bad' };
export const INCIDENT_STATUS_TONE: Record<IncidentStatus, Tone> = { open: 'bad', ack: 'warn', resolved: 'ok' };
export const PRIORITY_TONE: Record<AlertPriority, Tone> = { info: 'info', warning: 'warn', critical: 'bad' };
export const TASK_STATUS_TONE: Record<TaskStatus, Tone> = { todo: 'neutral', in_progress: 'warn', done: 'ok' };
export const PERFORMANCE_TONE: Record<PerformanceStatus, Tone> = {
  scheduled: 'neutral',
  live: 'ok',
  delayed: 'warn',
  done: 'info',
};
export const CLEANUP_TONE: Record<CleanupStatus, Tone> = { todo: 'bad', in_progress: 'warn', done: 'ok', verified: 'ok' };
export const CLEANUP_COLOR: Record<CleanupStatus, string> = {
  todo: '#FF5A6E',
  in_progress: '#FFC53D',
  done: '#2EF59A',
  verified: '#39FF14',
};

export const QUEUE_META: Record<QueueLevel, { label: string; color: string; tone: Tone; width: string }> = {
  low: { label: 'Free', color: '#2EF59A', tone: 'ok', width: '33%' },
  medium: { label: 'Busy', color: '#FFC53D', tone: 'warn', width: '66%' },
  high: { label: 'Packed', color: '#FF5A6E', tone: 'bad', width: '100%' },
};
