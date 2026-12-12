import { useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';
import { listMockZoneCrowd, subscribeMockZoneCrowd, type ZoneCrowd } from '../mocks/crowd';
import { useFanEventId } from './useFanEventId';

/** Live crowd level per zone. TEMP: backed by a local mock until the shared api has it. */
export function useZoneCrowd() {
  const eventId = useFanEventId();
  const queryClient = useQueryClient();
  const key = useMemo(() => ['fan', 'crowd', eventId], [eventId]);
  const q = useQuery({
    queryKey: key,
    enabled: !!eventId,
    queryFn: async () => listMockZoneCrowd(await api.map.listZones(eventId)),
  });

  useEffect(() => {
    if (!eventId) return;
    return subscribeMockZoneCrowd((c) =>
      queryClient.setQueryData<ZoneCrowd[]>(key, (prev) =>
        prev?.map((z) => (z.zone_id === c.zone_id ? c : z)),
      ),
    );
  }, [eventId, key, queryClient]);

  return { data: q.data, isLoading: q.isPending, error: q.error };
}
