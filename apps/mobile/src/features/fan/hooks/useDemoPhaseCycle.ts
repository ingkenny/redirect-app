import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { EVENT_PHASES, type Event as FestivalEvent, type EventPhase } from '@redirect/shared';
import { EVENT_SLUG, isMockMode } from '../../../lib/api';
import { sessionKeys } from '../../../lib/query-keys';

/**
 * Demo only (mock mode): cycles live -> exit -> cleanup -> ended in the cached event,
 * which is where useEventPhase() reads from. Returns undefined outside mock mode.
 */
export function useDemoPhaseCycle(): (() => void) | undefined {
  const queryClient = useQueryClient();
  const cycle = useCallback(() => {
    queryClient.setQueryData<FestivalEvent>(sessionKeys.event(EVENT_SLUG), (prev) => {
      if (!prev) return prev;
      const i = EVENT_PHASES.indexOf(prev.phase);
      return { ...prev, phase: EVENT_PHASES[(i + 1) % EVENT_PHASES.length]! };
    });
  }, [queryClient]);
  return isMockMode ? cycle : undefined;
}

/** Demo only (mock mode): sets the phase directly. */
export function useDemoSetPhase(): (phase: EventPhase) => void {
  const queryClient = useQueryClient();
  return useCallback(
    (phase) => {
      queryClient.setQueryData<FestivalEvent>(sessionKeys.event(EVENT_SLUG), (prev) => (prev ? { ...prev, phase } : prev));
    },
    [queryClient],
  );
}
