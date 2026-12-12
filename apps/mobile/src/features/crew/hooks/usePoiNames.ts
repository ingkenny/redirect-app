import { useMemo } from 'react';

import { useVenueData } from './useVenueData';

/** poi id -> name, for showing task locations as text. */
export function usePoiNames(): Record<string, string> {
  const { pois } = useVenueData();
  return useMemo(() => Object.fromEntries(pois.map((p) => [p.id, p.name])), [pois]);
}
