import type { Event as FestivalEvent, EventPhase } from '@redirect/shared';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, type ReactNode } from 'react';

import { api, EVENT_SLUG } from './api';
import { sessionKeys } from './query-keys';
import { useSession } from './session';

const DEFAULT_PHASE: EventPhase = 'live';

const PhaseContext = createContext<EventPhase | null>(null);

/**
 * Exposes the festival phase. The phase lives on the cached event (so it is persisted
 * offline); realtime updates are written into that cache.
 */
export function PhaseProvider({ children }: { children: ReactNode }) {
  const { event } = useSession();
  const queryClient = useQueryClient();
  const eventId = event?.id ?? null;

  useEffect(() => {
    if (!eventId) return;
    return api.events.subscribeToPhase(eventId, (phase) => {
      queryClient.setQueryData<FestivalEvent>(sessionKeys.event(EVENT_SLUG), (prev) =>
        prev ? { ...prev, phase } : prev,
      );
    });
  }, [eventId, queryClient]);

  return <PhaseContext.Provider value={event?.phase ?? DEFAULT_PHASE}>{children}</PhaseContext.Provider>;
}

export function useEventPhase(): EventPhase {
  const phase = useContext(PhaseContext);
  if (phase === null) throw new Error('useEventPhase must be used inside <PhaseProvider>');
  return phase;
}
