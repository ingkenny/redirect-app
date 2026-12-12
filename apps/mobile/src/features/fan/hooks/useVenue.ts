import type { Poi, Zone } from '@redirect/shared';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../lib/api';
import { useFanEventId } from './useFanEventId';

export type VenueData = { pois: Poi[]; zones: Zone[] };

/** Public POIs + zones of the venue. */
export function useVenue() {
  const eventId = useFanEventId();
  const q = useQuery({
    queryKey: ['fan', 'venue', eventId],
    enabled: !!eventId,
    staleTime: Infinity,
    queryFn: async (): Promise<VenueData> => {
      const [pois, zones] = await Promise.all([
        api.map.listPois(eventId, { publicOnly: true }),
        api.map.listZones(eventId),
      ]);
      return { pois, zones };
    },
  });
  return { data: q.data, isLoading: q.isPending, error: q.error, refetch: () => void q.refetch() };
}
