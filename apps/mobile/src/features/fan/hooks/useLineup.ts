import { useEffect, useMemo, useState } from 'react';
import { isNow, withDelay, type Artist, type Performance, type Poi } from '@redirect/shared';
import { mockPublicPois } from '../mocks/venue';
import { FAN_EVENT_ID, fanApi } from '../mocks/api';
import { useTempQuery } from './useTempQuery';

export type LineupData = {
  artists: Artist[];
  /** Sorted by start time. */
  performances: Performance[];
  /** Stage POIs, in map order. */
  stages: Poi[];
  artistsById: Record<string, Artist>;
  stagesById: Record<string, Poi>;
};

/**
 * Artists + performances + stages. Live: performance changes (delays, live) are merged in.
 * TEMP final version:
 *   const artists = useQuery({ queryKey: ['fan', 'artists', eventId], queryFn: () => api.lineup.listArtists(eventId) });
 *   const perfs = useQuery({ queryKey: ['fan', 'lineup', eventId], queryFn: () => api.lineup.listPerformances(eventId) });
 *   + api.lineup.subscribeToPerformances -> queryClient.setQueryData(['fan', 'lineup', eventId], ...)
 *   stages from useVenue() (api.map.listPois).
 */
export function useLineup() {
  const q = useTempQuery(
    () =>
      Promise.all([fanApi.lineup.listArtists(FAN_EVENT_ID), fanApi.lineup.listPerformances(FAN_EVENT_ID)]),
    [],
  );
  const [patches, setPatches] = useState<Record<string, Performance>>({});

  useEffect(
    () =>
      fanApi.lineup.subscribeToPerformances(FAN_EVENT_ID, (p) => setPatches((prev) => ({ ...prev, [p.id]: p }))),
    [],
  );

  const data = useMemo<LineupData | undefined>(() => {
    if (!q.data) return undefined;
    const [artists, perfs] = q.data;
    const stages = mockPublicPois.filter((p) => p.kind === 'stage'); // TEMP: from useVenue()
    return {
      artists,
      performances: perfs.map((p) => patches[p.id] ?? p),
      stages,
      artistsById: Object.fromEntries(artists.map((a) => [a.id, a])),
      stagesById: Object.fromEntries(stages.map((s) => [s.id, s])),
    };
  }, [q.data, patches]);

  return { data, isLoading: q.isLoading, error: q.error, refetch: q.refetch };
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
