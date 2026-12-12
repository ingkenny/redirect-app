// TEMP: returns no URL until src/lib/api.ts (Rares) exists, so VenueMap draws its built-in beach ground.
//
// Contract (docs/CONTRACT.md): api.events.getVenueMapUrl(event: Event): Promise<string | null>
// It takes the whole Event (it reads event.venue_map_path), not an event id.
// Final code, once `api` and the current Event are available:
//
//   import { useQuery } from '@tanstack/react-query';
//   import { api } from '../../lib/api';
//   import { useSession } from '../../lib/session';
//
//   export function useVenueMapUrl(): VenueMapUrlResult {
//     const { event } = useSession(); // or: useQuery(['fan', 'event', slug], () => api.events.getEvent(slug))
//     const q = useQuery({
//       queryKey: ['fan', 'venueMap', event?.id],
//       queryFn: () => api.events.getVenueMapUrl(event!),
//       enabled: !!event,
//       staleTime: Infinity,
//     });
//     return { url: q.data ?? undefined, isLoading: q.isLoading };
//   }

export type VenueMapUrlResult = {
  /** undefined = no image (none uploaded, or not loaded yet) -> VenueMap shows the vector ground. */
  url: string | undefined;
  isLoading: boolean;
};

export function useVenueMapUrl(): VenueMapUrlResult {
  return { url: undefined, isLoading: false };
}
