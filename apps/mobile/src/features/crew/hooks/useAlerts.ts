import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';
import { useSession } from '@/lib/session';
import { crewKeys } from './keys';

/** Alerts that target me, newest first. Live ones are added by useCrewAlerts. */
export function useAlerts() {
  const { eventId } = useSession();
  return useQuery({
    queryKey: crewKeys.alerts(eventId ?? ''),
    queryFn: () => api.alerts.listAlerts(eventId!),
    enabled: eventId !== null,
  });
}
