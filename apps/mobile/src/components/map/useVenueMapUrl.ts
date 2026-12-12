// TEMP: replace with api.events.getVenueMapUrl (src/lib/api.ts) + eventId from useSession().
// Final shape:
//   const { eventId } = useSession();
//   return useQuery({ queryKey: ['fan', 'venueMap', eventId], queryFn: () => api.events.getVenueMapUrl(eventId) });
// Until then there is no image and VenueMap draws its built-in vector ground.

export type VenueMapUrlResult = { url: string | undefined; isLoading: boolean };

export function useVenueMapUrl(): VenueMapUrlResult {
  return { url: undefined, isLoading: false };
}
