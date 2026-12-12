import { useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { ExitWithStatus, GateStatus } from '@redirect/shared';
import { api, isMockMode } from '../../../lib/api';
import { mockPublicPois } from '../mocks/venue';
import { useFanEventId } from './useFanEventId';

/** Exit gates with live status (open/closed, queue, wait). */
export function useExits() {
  const eventId = useFanEventId();
  const queryClient = useQueryClient();
  const key = useMemo(() => ['fan', 'exits', eventId], [eventId]);
  const q = useQuery({
    queryKey: key,
    enabled: !!eventId,
    queryFn: async () => {
      const exits = await api.exits.listExits(eventId);
      // TEMP: shared mock exits sit on the old map layout; move them to the local beach layout (Robert).
      if (!isMockMode) return exits;
      return exits.map((e) => ({ ...e, poi: mockPublicPois.find((p) => p.id === e.poi.id) ?? e.poi }));
    },
  });

  useEffect(() => {
    if (!eventId) return;
    return api.exits.subscribeToExits(eventId, (gate: GateStatus) =>
      queryClient.setQueryData<ExitWithStatus[]>(key, (prev) =>
        prev?.map((e) => (e.poi.id === gate.poi_id ? { ...e, gate } : e)),
      ),
    );
  }, [eventId, key, queryClient]);

  return { data: q.data, isLoading: q.isPending, error: q.error, refetch: () => void q.refetch() };
}
