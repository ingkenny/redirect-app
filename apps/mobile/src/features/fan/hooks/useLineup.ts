import { useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isNow, withDelay, type Artist, type Performance, type Poi } from '@redirect/shared';
import { api } from '../../../lib/api';
import { useFanEventId } from './useFanEventId';
import { useVenue } from './useVenue';

export type LineupData = {
  artists: Artist[];
  /** Sorted by start time. */
  performances: Performance[];
  /** Stage POIs, in map order. */
  stages: Poi[];
  artistsById: Record<string, Artist>;
  stagesById: Record<string, Poi>;
};

/** Artists + performances + stages. Live: performance changes (delays, live) are merged into the cache. */
export function useLineup() {
  const eventId = useFanEventId();
  const queryClient = useQueryClient();
  const artists = useQuery({
    queryKey: ['fan', 'artists', eventId],
    enabled: !!eventId,
    queryFn: () => api.lineup.listArtists(eventId),
  });
  const perfs = useQuery({
    queryKey: ['fan', 'lineup', eventId],
    enabled: !!eventId,
    queryFn: () => api.lineup.listPerformances(eventId),
  });
  const venue = useVenue();

  useEffect(() => {
    if (!eventId) return;
    return api.lineup.subscribeToPerformances(eventId, (p) =>
      queryClient.setQueryData<Performance[]>(['fan', 'lineup', eventId], (prev) =>
        prev ? prev.map((x) => (x.id === p.id ? p : x)) : prev,
      ),
    );
  }, [eventId, queryClient]);

  const data = useMemo<LineupData | undefined>(() => {
    if (!artists.data || !perfs.data || !venue.data) return undefined;
    const stages = venue.data.pois.filter((p) => p.kind === 'stage');
    return {
      artists: artists.data,
      performances: perfs.data,
      stages,
      artistsById: Object.fromEntries(artists.data.map((a) => [a.id, a])),
      stagesById: Object.fromEntries(stages.map((s) => [s.id, s])),
    };
  }, [artists.data, perfs.data, venue.data]);

  return {
    data,
    isLoading: artists.isPending || perfs.isPending || venue.isLoading,
    error: artists.error ?? perfs.error ?? venue.error,
    refetch: () => {
      void artists.refetch();
      void perfs.refetch();
      venue.refetch();
    },
  };
}

export type SetState = 'live' | 'upcoming' | 'done';

/** Where a set is right now, using its delayed times. */
export function setState(p: Performance, now: number): SetState {
  const shifted = withDelay(p);
  if (p.status === 'live' || isNow(shifted, now)) return 'live';
  if (p.status === 'done' || new Date(shifted.ends_at).getTime() <= now) return 'done';
  return 'upcoming';
}

const SIX_HOURS = 6 * 60 * 60 * 1000;
const pad = (n: number) => String(n).padStart(2, '0');

/** Festival day 'YYYY-MM-DD': sets before 06:00 belong to the night before. */
export function festivalDay(iso: string): string {
  const d = new Date(new Date(iso).getTime() - SIX_HOURS);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
