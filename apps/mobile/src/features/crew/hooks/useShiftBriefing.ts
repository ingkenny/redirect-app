import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';
import { crewKeys } from './keys';

/** AI briefing for a shift. Generated once per shift and cached; refetch() asks for a new one. */
export function useShiftBriefing(shiftId: string | null) {
  return useQuery({
    queryKey: crewKeys.briefing(shiftId ?? ''),
    queryFn: () => api.ai.getShiftBriefing(shiftId!),
    enabled: shiftId !== null,
    staleTime: Infinity,
    retry: 0,
  });
}
