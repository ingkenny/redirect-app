import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../lib/api';
import { useFanEventId } from './useFanEventId';

/** Exit gates with live status (open/closed, queue, wait). */
export function useExits(poll = false) {
  const eventId = useFanEventId();
  const key = useMemo(() => ['fan', 'exits', eventId], [eventId]);
  const q = useQuery({
    queryKey: key,
    enabled: !!eventId,
    refetchInterval: poll ? 30_000 : false,
    refetchOnMount: 'always',
    queryFn: () => api.exits.listExits(eventId),
  });

  return { data: q.data, isLoading: q.isPending, error: q.error, refetch: () => void q.refetch() };
}
