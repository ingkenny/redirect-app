import { useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { ExitWithStatus, GateStatus } from '@redirect/shared';
import { api } from '../../../lib/api';
import { useFanEventId } from './useFanEventId';

/** Exit gates with live status (open/closed, queue, wait). */
export function useExits() {
  const eventId = useFanEventId();
  const queryClient = useQueryClient();
  const key = useMemo(() => ['fan', 'exits', eventId], [eventId]);
  const q = useQuery({
    queryKey: key,
    enabled: !!eventId,
    queryFn: () => api.exits.listExits(eventId),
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
