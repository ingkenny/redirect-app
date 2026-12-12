import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';
import { useSession } from '@/lib/session';
import { crewKeys } from './keys';

export function useMyTasks() {
  const { eventId } = useSession();
  return useQuery({
    queryKey: crewKeys.tasks(eventId ?? ''),
    queryFn: () => api.crew.listMyTasks(eventId!),
    enabled: eventId !== null,
  });
}
