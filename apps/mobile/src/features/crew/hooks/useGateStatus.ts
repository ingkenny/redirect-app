import type { ExitWithStatus, GateStatusInput } from '@redirect/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { api } from '@/lib/api';
import { useSession } from '@/lib/session';
import { crewKeys } from './keys';

/** Live status of one exit gate (my post) and an optimistic updater. */
export function useGateStatus(poiId: string | null) {
  const { eventId } = useSession();
  const queryClient = useQueryClient();
  const key = crewKeys.exits(eventId ?? '');

  const query = useQuery({
    queryKey: key,
    queryFn: () => api.exits.listExits(eventId!),
    enabled: eventId !== null,
  });

  // Other changes to the gate (organizer, mock drift) arrive live.
  useEffect(() => {
    if (!eventId) return;
    return api.exits.subscribeToExits(eventId, (gate) =>
      queryClient.setQueryData<ExitWithStatus[]>(key, (prev) =>
        prev?.map((e) => (e.poi.id === gate.poi_id ? { ...e, gate } : e)),
      ),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId, queryClient]);

  const update = useMutation({
    mutationFn: (patch: GateStatusInput) => api.exits.updateGateStatus(poiId!, patch),
    onMutate: async (patch) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ExitWithStatus[]>(key);
      queryClient.setQueryData<ExitWithStatus[]>(key, (prev) =>
        prev?.map((e) => (e.poi.id === poiId ? { ...e, gate: { ...e.gate, ...patch } } : e)),
      );
      return { previous };
    },
    onError: (_e, _p, context) => {
      if (context) queryClient.setQueryData(key, context.previous);
    },
    onSuccess: (gate) =>
      queryClient.setQueryData<ExitWithStatus[]>(key, (prev) =>
        prev?.map((e) => (e.poi.id === gate.poi_id ? { ...e, gate } : e)),
      ),
  });

  const exit = query.data?.find((e) => e.poi.id === poiId) ?? null;
  return { query, exit, update };
}
