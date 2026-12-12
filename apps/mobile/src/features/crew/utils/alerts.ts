import type { Alert, AlertPriority } from '@redirect/shared';
import type { QueryClient } from '@tanstack/react-query';

import type { Tone } from '@/theme';
import { crewKeys } from '../hooks/keys';

export const alertPriorityTone: Record<AlertPriority, Tone> = {
  info: 'info',
  warning: 'warning',
  critical: 'critical',
};

/** Prepends a live alert to the cached list (no duplicates). */
export function addAlertToCache(queryClient: QueryClient, eventId: string, alert: Alert) {
  queryClient.setQueryData<Alert[]>(crewKeys.alerts(eventId), (prev) =>
    prev?.some((a) => a.id === alert.id) ? prev : [alert, ...(prev ?? [])],
  );
}

export function findCachedAlert(queryClient: QueryClient, eventId: string, alertId: string): Alert | null {
  return queryClient.getQueryData<Alert[]>(crewKeys.alerts(eventId))?.find((a) => a.id === alertId) ?? null;
}

export function formatAlertTime(iso: string, now: number = Date.now()): string {
  const minutes = Math.round((now - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/** Fake critical alert for the mock-mode demo button. */
export function makeTestCriticalAlert(eventId: string): Alert {
  return {
    id: `test-${Date.now()}`,
    event_id: eventId,
    author_id: null,
    title: 'Evacuate Main Stage pit',
    body: 'Crowd crush risk in front of Main Stage. Stop entry to the pit and guide people to the side exits.',
    priority: 'critical',
    audience: { roles: ['staff', 'volunteer', 'lead'] },
    created_at: new Date().toISOString(),
  };
}
