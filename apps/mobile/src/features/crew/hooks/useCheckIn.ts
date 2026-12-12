import type { CurrentShift, ShiftAssignment } from '@redirect/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';
import { useSession } from '@/lib/session';
import { crewKeys } from './keys';

export type CheckInAction = { type: 'in'; scannedPoiId?: string } | { type: 'out' };

/** Check in / out of a shift, optimistically: the Now screen updates at once and rolls back on error. */
export function useCheckIn(shiftId: string | null) {
  const { eventId } = useSession();
  const queryClient = useQueryClient();
  const key = crewKeys.shift(eventId ?? '');

  const patchAssignment = (patch: (a: ShiftAssignment) => ShiftAssignment) =>
    queryClient.setQueryData<CurrentShift | null>(key, (prev) =>
      prev && prev.shift.id === shiftId ? { ...prev, assignment: patch(prev.assignment) } : prev,
    );

  return useMutation({
    mutationFn: (action: CheckInAction): Promise<ShiftAssignment> => {
      if (!shiftId) throw new Error('No shift to check in to');
      return action.type === 'in' ? api.crew.checkIn(shiftId, action.scannedPoiId) : api.crew.checkOut(shiftId);
    },
    onMutate: async (action) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<CurrentShift | null>(key);
      const now = new Date().toISOString();
      patchAssignment((a) =>
        action.type === 'in' ? { ...a, checked_in_at: now, checked_out_at: null } : { ...a, checked_out_at: now },
      );
      return { previous };
    },
    onError: (_error, _action, context) => {
      if (context) queryClient.setQueryData(key, context.previous);
    },
    onSuccess: (assignment) => patchAssignment(() => assignment),
  });
}
