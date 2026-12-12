import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';
import { useSession } from '@/lib/session';
import { crewKeys } from './keys';

/** Totals for the end-of-festival crew recap. */
export function useShiftRecap() {
  const { eventId } = useSession();
  return useQuery({
    queryKey: crewKeys.recap(eventId ?? ''),
    queryFn: () => api.crew.getMyShiftRecap(eventId!),
    enabled: eventId !== null,
  });
}
