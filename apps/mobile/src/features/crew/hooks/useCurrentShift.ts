import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';
import { useSession } from '@/lib/session';
import { crewKeys } from './keys';

/** The shift happening now (or the next one today); data is null when there is none. */
export function useCurrentShift() {
  const { eventId } = useSession();
  return useQuery({
    queryKey: crewKeys.shift(eventId ?? ''),
    queryFn: () => api.crew.getMyCurrentShift(eventId!),
    enabled: eventId !== null,
  });
}
