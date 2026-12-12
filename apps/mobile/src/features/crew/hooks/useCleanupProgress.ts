import type { CleanupKind } from '@redirect/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { api } from '@/lib/api';
import { useSession } from '@/lib/session';
import { crewKeys } from './keys';

/** All setup or cleanup zones with assignments (lead view), refreshed live, plus "verify zone". */
export function useCleanupProgress(kind: CleanupKind) {
  const { eventId } = useSession();
  const queryClient = useQueryClient();
  const key = crewKeys.cleanupProgress(eventId ?? '', kind);

  const query = useQuery({
    queryKey: key,
    queryFn: () => api.cleanup.listCleanupProgress(eventId!, kind),
    enabled: eventId !== null,
  });

  useEffect(() => {
    if (!eventId) return;
    return api.cleanup.subscribeToCleanup(eventId, () => void queryClient.invalidateQueries({ queryKey: key }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId, kind, queryClient]);

  const verify = useMutation({
    mutationFn: (cleanupZoneId: string) => api.cleanup.verifyCleanupZone(cleanupZoneId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: key }),
  });

  return { query, verify };
}
