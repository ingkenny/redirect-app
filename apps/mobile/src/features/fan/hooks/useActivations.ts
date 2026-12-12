import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Activation } from '@redirect/shared';
import { api } from '../../../lib/api';
import { useFanEventId } from './useFanEventId';

export type ActivationState = 'live' | 'upcoming' | 'done';

export function activationState(a: Activation, now: number): ActivationState {
  if (new Date(a.ends_at).getTime() <= now) return 'done';
  if (new Date(a.starts_at).getTime() <= now) return 'live';
  return 'upcoming';
}

const ORDER: Record<ActivationState, number> = { live: 0, upcoming: 1, done: 2 };

/** Brand activations with live queue levels. Live first, then upcoming, then done. */
export function useActivations(now: number) {
  const eventId = useFanEventId();
  const key = useMemo(() => ['fan', 'activations', eventId], [eventId]);
  const q = useQuery({ queryKey: key, enabled: !!eventId, queryFn: () => api.activations.listActivations(eventId) });

  const data = useMemo(
    () =>
      q.data
        ? [...q.data].sort(
            (a, b) => ORDER[activationState(a, now)] - ORDER[activationState(b, now)] || a.starts_at.localeCompare(b.starts_at),
          )
        : undefined,
    [q.data, now],
  );

  return { data, isLoading: q.isPending, error: q.error, refetch: () => void q.refetch() };
}
