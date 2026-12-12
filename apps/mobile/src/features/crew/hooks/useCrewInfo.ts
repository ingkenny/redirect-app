import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';
import { useSession } from '@/lib/session';
import { crewKeys } from './keys';

const ONE_HOUR = 60 * 60 * 1000;

/** Crew info pages and useful contacts. Rarely change; persisted, so they work offline. */
export function useCrewInfo() {
  const { eventId } = useSession();
  const pages = useQuery({
    queryKey: crewKeys.infoPages(eventId ?? ''),
    queryFn: () => api.info.listInfoPages(eventId!, 'crew'),
    enabled: eventId !== null,
    staleTime: ONE_HOUR,
  });
  const contacts = useQuery({
    queryKey: crewKeys.contacts(eventId ?? ''),
    queryFn: () => api.info.listContacts(eventId!, 'crew'),
    enabled: eventId !== null,
    staleTime: ONE_HOUR,
  });
  return { pages, contacts };
}
