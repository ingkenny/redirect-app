import { matchesAudience, type Alert } from '@redirect/shared';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

import { api } from '@/lib/api';
import { useSession } from '@/lib/session';
import { addAlertToCache } from '../utils/alerts';
import { isCriticalAlertOpen } from '../utils/criticalAlertState';
import { useCurrentShift } from './useCurrentShift';

/**
 * Mount once in the crew layout: listens for live alerts, adds them to the list cache
 * and opens the full-screen critical alert (from any crew screen) when one targets me.
 * Returns `handleAlert` so the mock-mode demo button can inject an alert through the same path.
 */
export function useCrewAlerts() {
  const { eventId, membership } = useSession();
  const queryClient = useQueryClient();
  const zoneId = useCurrentShift().data?.post?.zone_id ?? null;

  // Latest values for the long-lived subscription callback.
  const latest = useRef({ membership, zoneId });
  latest.current = { membership, zoneId };

  const handleAlert = useCallback(
    (alert: Alert) => {
      if (!eventId) return;
      addAlertToCache(queryClient, eventId, alert);
      const { membership: me, zoneId: zone } = latest.current;
      if (alert.priority === 'critical' && matchesAudience(alert, me, zone) && !isCriticalAlertOpen()) {
        router.push({ pathname: '/critical-alert', params: { id: alert.id } });
      }
    },
    [eventId, queryClient],
  );

  useEffect(() => {
    if (!eventId || !membership) return;
    return api.alerts.subscribeToAlerts(eventId, handleAlert);
  }, [eventId, membership, handleAlert]);

  return { handleAlert };
}
