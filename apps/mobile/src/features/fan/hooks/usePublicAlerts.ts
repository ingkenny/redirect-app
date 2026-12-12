import { useEffect, useMemo, useState } from 'react';
import type { Alert } from '@redirect/shared';
import { FAN_EVENT_ID, fanApi } from '../mocks/api';
import { FAN_FEED_INTERVAL_MS, buildFanMockAlerts, fanAlertFeed } from '../mocks/alerts';
import { useTempQuery } from './useTempQuery';

/**
 * Public alerts (audience.is_public), newest first, updated live.
 * `liveIds` = alerts that arrived while the screen was open (to highlight them).
 * TEMP final version:
 *   useQuery({ queryKey: ['fan', 'alerts', eventId], queryFn: () => api.alerts.listAlerts(eventId, { publicOnly: true }) })
 *   + api.alerts.subscribeToAlerts(eventId, cb, { publicOnly: true }) -> prepend into the query cache.
 */
export function usePublicAlerts() {
  const q = useTempQuery(async () => {
    const list = await fanApi.alerts.listAlerts(FAN_EVENT_ID, { publicOnly: true });
    return [...list, ...buildFanMockAlerts(Date.now())]; // TEMP supplement
  }, []);
  const [incoming, setIncoming] = useState<Alert[]>([]);

  useEffect(() => {
    const add = (alert: Alert) => {
      if (alert.audience.is_public) setIncoming((prev) => [alert, ...prev.filter((x) => x.id !== alert.id)]);
    };
    const unsubscribe = fanApi.alerts.subscribeToAlerts(FAN_EVENT_ID, add, { publicOnly: true });

    // TEMP: local 45 s feed of public alerts for the demo.
    let i = 0;
    const timer = setInterval(() => {
      const t = fanAlertFeed[i++ % fanAlertFeed.length]!;
      const now = Date.now();
      add({ ...t, id: `fan-feed-${now}`, event_id: FAN_EVENT_ID, author_id: null, audience: { is_public: true }, created_at: new Date(now).toISOString() });
    }, FAN_FEED_INTERVAL_MS);

    return () => {
      unsubscribe();
      clearInterval(timer);
    };
  }, []);

  const data = useMemo(() => {
    if (!q.data) return undefined;
    const seen = new Set<string>();
    return [...incoming, ...q.data]
      .filter((a) => a.audience.is_public === true && !seen.has(a.id) && (seen.add(a.id), true))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [q.data, incoming]);

  const liveIds = useMemo(() => new Set(incoming.map((a) => a.id)), [incoming]);

  return { data, liveIds, isLoading: q.isLoading, error: q.error, refetch: q.refetch };
}
