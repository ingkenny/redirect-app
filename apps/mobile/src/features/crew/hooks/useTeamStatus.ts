import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';
import { useSession } from '@/lib/session';
import { crewKeys } from './keys';

/** The lead's team: who is on shift, checked in, and how many open tasks each has. */
export function useTeamStatus() {
  const { membership } = useSession();
  const teamId = membership?.team_id ?? null;
  return useQuery({
    queryKey: crewKeys.team(teamId ?? ''),
    queryFn: () => api.crew.listTeamStatus(teamId!),
    enabled: teamId !== null,
    refetchInterval: 60 * 1000,
  });
}
