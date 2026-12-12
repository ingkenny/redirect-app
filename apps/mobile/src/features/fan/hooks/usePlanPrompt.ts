import { useCallback } from 'react';
import { formatTime, withDelay } from '@redirect/shared';
import { useFavorites } from './useFavorites';
import { useLineup } from './useLineup';

export const PLAN_CHIP = 'Plan my night';

/** Builds the "Plan my night" prompt from the favorites. `hasFavorites` is false when there is nothing to plan. */
export function usePlanPrompt() {
  const { data } = useLineup();
  const { ids } = useFavorites();
  const favs = (data?.performances ?? [])
    .filter((p) => ids.has(p.id))
    .sort((a, b) => withDelay(a).starts_at.localeCompare(withDelay(b).starts_at));

  const build = useCallback((): string => {
    const lines = favs.map((p) => {
      const s = withDelay(p);
      const artist = data?.artistsById[p.artist_id]?.name ?? 'TBA';
      const stage = data?.stagesById[p.stage_poi_id]?.name ?? 'Stage';
      const delay = p.delay_min > 0 ? ` (delayed +${p.delay_min} min)` : '';
      return `- ${artist}, ${stage}, ${formatTime(s.starts_at)}-${formatTime(s.ends_at)}${delay}`;
    });
    return [
      `It is ${formatTime(new Date().toISOString())} now. My favorite sets:`,
      lines.length ? lines.join('\n') : '(none yet)',
      'Build me a plan for tonight from these favorite sets, resolve clashes, add food/water breaks and the best exit at the end. Short bullet timeline.',
    ].join('\n');
  }, [favs, data]);

  return { build, hasFavorites: favs.length > 0, ready: !!data };
}
