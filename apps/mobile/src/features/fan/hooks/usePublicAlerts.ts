import { useMemo, useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, isMockMode } from '../../../lib/api';
import { buildFanMockAlerts } from '../mocks/alerts';
import { getLiveAlerts, subscribeLiveAlerts } from '../realtime/liveAlerts';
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
  const incoming = useSyncExternalStore(subscribeLiveAlerts, getLiveAlerts);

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
