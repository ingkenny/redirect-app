import { useMemo } from 'react';
import { rankExits, type Point, type RankedExit } from '@redirect/shared';
import { useExits } from './useExits';

/** Exits ranked best first (wait + walk via scoreExit) from `from`; closed gates last. Updates live. */
export function useRecommendedExit(from: Point | undefined, poll = false) {
  const exits = useExits(poll);
  const ranked = useMemo<RankedExit[] | undefined>(
    () => (exits.data && from ? rankExits(exits.data, from) : undefined),
    [exits.data, from],
  );
  const best = ranked?.[0]?.total_min != null ? ranked[0] : undefined;
  return { ...exits, ranked, best };
}
