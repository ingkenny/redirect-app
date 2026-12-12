import { useQuery } from '@tanstack/react-query';
import { api } from '../../../lib/api';
import { useFanEventId } from './useFanEventId';

/** Published recaps, newest day first. */
export function useRecaps() {
  const eventId = useFanEventId();
  const q = useQuery({
    queryKey: ['fan', 'recaps', eventId],
    enabled: !!eventId,
    queryFn: () => api.recap.listPublishedRecaps(eventId),
  });
  return { data: q.data, isLoading: q.isPending, error: q.error, refetch: () => void q.refetch() };
}

/** One published recap (slides resolved) + my personal stats for that day. */
export function useRecapDay(day: string) {
  const eventId = useFanEventId();
  const q = useQuery({
    queryKey: ['fan', 'recap', eventId, day],
    enabled: !!eventId && !!day,
    queryFn: async () => {
      const [recap, stats] = await Promise.all([
        api.recap.getPublishedRecap(eventId, day),
        api.recap.getMyRecapStats(eventId, day).catch(() => null),
      ]);
      return { recap, stats };
    },
  });
  return { data: q.data, isLoading: q.isPending, error: q.error, refetch: () => void q.refetch() };
}
