import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';
import { useSession } from '@/lib/session';
import { crewKeys } from './keys';

const TEN_MINUTES = 10 * 60 * 1000;

/** All pois (crew see posts too) and zones of the event, for VenueMap. Changes rarely. */
export function useVenueData() {
  const { eventId } = useSession();
  const pois = useQuery({
    queryKey: crewKeys.pois(eventId ?? ''),
    queryFn: () => api.map.listPois(eventId!),
    enabled: eventId !== null,
    staleTime: TEN_MINUTES,
  });
  const zones = useQuery({
    queryKey: crewKeys.zones(eventId ?? ''),
    queryFn: () => api.map.listZones(eventId!),
    enabled: eventId !== null,
    staleTime: TEN_MINUTES,
  });
  return {
    pois: pois.data ?? [],
    zones: zones.data ?? [],
    isLoading: pois.isPending,
    isError: pois.isError,
    refetch: () => {
      void pois.refetch();
      void zones.refetch();
    },
  };
}
