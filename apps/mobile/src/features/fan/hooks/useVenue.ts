import type { Poi, Zone } from '@redirect/shared';
import { useQuery } from '@tanstack/react-query';
import { api, isMockMode } from '../../../lib/api';
import { mockPublicPois, mockZones } from '../mocks/venue';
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
      // TEMP: the shared map mock still has the old layout; in mock mode use the local beach layout (Robert).
      if (isMockMode) return { pois: mockPublicPois, zones: mockZones };
      const [pois, zones] = await Promise.all([
        api.map.listPois(eventId, { publicOnly: true }),
        api.map.listZones(eventId),
      ]);
      return { pois, zones };
    },
  });
  return { data: q.data, isLoading: q.isPending, error: q.error, refetch: () => void q.refetch() };
}
