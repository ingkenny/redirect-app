import { useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Activation, QueueLevel } from '@redirect/shared';
import { api, isMockMode } from '../../../lib/api';
import { useFanEventId } from './useFanEventId';

export type ActivationState = 'live' | 'upcoming' | 'done';

export function activationState(a: Activation, now: number): ActivationState {
  if (new Date(a.ends_at).getTime() <= now) return 'done';
  if (new Date(a.starts_at).getTime() <= now) return 'live';
  return 'upcoming';
}

const ORDER: Record<ActivationState, number> = { live: 0, upcoming: 1, done: 2 };
const LEVELS: QueueLevel[] = ['low', 'medium', 'high'];
/** TEMP: mock-mode queue drift so the demo looks live (the shared mock has no drift). */
const DRIFT_MS = 30_000;

/** Brand activations with live queue levels. Live first, then upcoming, then done. */
export function useActivations(now: number) {
  const eventId = useFanEventId();
  const queryClient = useQueryClient();
  const key = useMemo(() => ['fan', 'activations', eventId], [eventId]);
  const q = useQuery({ queryKey: key, enabled: !!eventId, queryFn: () => api.activations.listActivations(eventId) });

  useEffect(() => {
    if (!eventId) return;
    const patch = (a: Activation) =>
      queryClient.setQueryData<Activation[]>(key, (prev) => prev?.map((x) => (x.id === a.id ? a : x)));
    const unsubscribe = api.activations.subscribeToActivations(eventId, patch);
    const timer = isMockMode
      ? setInterval(() => {
          const list = queryClient.getQueryData<Activation[]>(key);
          if (!list?.length) return;
          const a = list[Math.floor(Math.random() * list.length)]!;
          const others = LEVELS.filter((l) => l !== a.queue_level);
          patch({ ...a, queue_level: others[Math.floor(Math.random() * others.length)]! });
        }, DRIFT_MS)
      : undefined;
    return () => {
      unsubscribe();
      if (timer) clearInterval(timer);
    };
  }, [eventId, key, queryClient]);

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
