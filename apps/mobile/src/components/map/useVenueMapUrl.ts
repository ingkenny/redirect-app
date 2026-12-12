import { useQuery } from '@tanstack/react-query';
import { api, isMockMode } from '../../lib/api';
import { useSession } from '../../lib/session';

export type VenueMapUrlResult = {
  /** undefined = no image (none uploaded, or not loaded yet) -> VenueMap shows the vector ground. */
  url: string | undefined;
  isLoading: boolean;
};

/** Venue image from api.events.getVenueMapUrl(event). Mock mode keeps the built-in vector beach ground. */
export function useVenueMapUrl(): VenueMapUrlResult {
  const { event } = useSession();
  const q = useQuery({
    queryKey: ['fan', 'venueMap', event?.id, event?.venue_map_path],
    queryFn: () => api.events.getVenueMapUrl(event!),
    enabled: !!event && !isMockMode,
    staleTime: Infinity,
  });
  return { url: q.data ?? undefined, isLoading: q.isLoading };
}
