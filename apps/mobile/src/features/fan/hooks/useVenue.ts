import type { Poi, Zone } from '@redirect/shared';
import { mockPublicPois, mockZones } from '../mocks/venue';
import { useTempQuery } from './useTempQuery';

export type VenueData = { pois: Poi[]; zones: Zone[] };

/**
 * Public POIs + zones of the venue.
 * TEMP: reads the local beach layout (mocks/venue.ts) because the shared map mock still has the old layout.
 * Final version:
 *   useQuery({ queryKey: ['fan', 'venue', eventId], staleTime: Infinity, queryFn: async () => {
 *     const [pois, zones] = await Promise.all([api.map.listPois(eventId, { publicOnly: true }), api.map.listZones(eventId)]);
 *     return { pois, zones };
 *   } })
 */
export function useVenue() {
  return useTempQuery<VenueData>(
    () => new Promise((resolve) => setTimeout(() => resolve({ pois: mockPublicPois, zones: mockZones }), 250)),
    [],
  );
}
