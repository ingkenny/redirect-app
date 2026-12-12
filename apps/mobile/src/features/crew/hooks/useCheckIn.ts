import type { CurrentShift, ShiftAssignment } from '@redirect/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';
import { useSession } from '@/lib/session';
import { crewKeys } from './keys';

type Action = { type: 'in'; scannedPoiId?: string } | { type: 'out' };

/** Check in / out of a shift; writes the new assignment into the current-shift cache. */
export function useCheckIn(shiftId: string | null) {
  const { eventId } = useSession();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (action: Action): Promise<ShiftAssignment> => {
      if (!shiftId) throw new Error('No shift to check in to');
      return action.type === 'in' ? api.crew.checkIn(shiftId, action.scannedPoiId) : api.crew.checkOut(shiftId);
    },
    onSuccess: (assignment) => {
      queryClient.setQueryData<CurrentShift | null>(crewKeys.shift(eventId ?? ''), (prev) =>
        prev && prev.shift.id === assignment.shift_id ? { ...prev, assignment } : prev,
      );
    },
  });
}
