import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Alert } from '@redirect/shared';
import { api, isMockMode } from '../../../lib/api';
import { FAN_FEED_INTERVAL_MS, buildFanMockAlerts, fanAlertFeed, subscribeDemoAlerts } from '../mocks/alerts';
import { notifyAlert } from '../notifications';
import { useFanEventId } from './useFanEventId';

/**
 * Public alerts (audience.is_public), newest first, updated live.
 * `liveIds` = alerts that arrived while the screen was open (to highlight them).
 */
export function usePublicAlerts() {
  const eventId = useFanEventId();
  const q = useQuery({
    queryKey: ['fan', 'alerts', eventId],
    enabled: !!eventId,
    queryFn: async () => {
      const list = await api.alerts.listAlerts(eventId, { publicOnly: true });
      // TEMP: richer demo feed in mock mode until the shared mock has more public alerts (Robert).
      return isMockMode ? [...list, ...buildFanMockAlerts(Date.now())] : list;
    },
  });
  const [incoming, setIncoming] = useState<Alert[]>([]);

  useEffect(() => {
    if (!eventId) return;
    const add = (alert: Alert) => {
      if (!alert.audience.is_public) return;
      void notifyAlert(alert);
      setIncoming((prev) => [alert, ...prev.filter((x) => x.id !== alert.id)]);
    };
    const unsubscribe = api.alerts.subscribeToAlerts(eventId, add, { publicOnly: true });

    // TEMP: local 45 s feed of public alerts for the demo (mock mode only).
    let i = 0;
    const timer = isMockMode
      ? setInterval(() => {
          const t = fanAlertFeed[i++ % fanAlertFeed.length]!;
          const now = Date.now();
          add({ ...t, id: `fan-feed-${now}`, event_id: eventId, author_id: null, audience: { is_public: true }, created_at: new Date(now).toISOString() });
        }, FAN_FEED_INTERVAL_MS)
      : undefined;

    const unsubscribeDemo = isMockMode ? subscribeDemoAlerts(add) : undefined;

    return () => {
      unsubscribe();
      unsubscribeDemo?.();
      if (timer) clearInterval(timer);
    };
  }, [eventId]);

  const data = useMemo(() => {
    if (!q.data) return undefined;
    const seen = new Set<string>();
    return [...incoming, ...q.data]
      .filter((a) => a.audience.is_public === true && !seen.has(a.id) && (seen.add(a.id), true))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [q.data, incoming]);

  const liveIds = useMemo(() => new Set(incoming.map((a) => a.id)), [incoming]);

  return { data, liveIds, isLoading: q.isPending, error: q.error, refetch: () => void q.refetch() };
}
