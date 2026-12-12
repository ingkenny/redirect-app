import type { CleanupAssignment, CleanupPhotoKind, MyCleanupAssignment, UploadFile } from '@redirect/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';
import { useSession } from '@/lib/session';
import { crewKeys } from './keys';

/** My cleanup zone + checklist, with mutations for the checklist, photos and "zone clean". */
export function useCleanupAssignment() {
  const { eventId } = useSession();
  const queryClient = useQueryClient();
  const key = crewKeys.cleanup(eventId ?? '');

  const query = useQuery({
    queryKey: key,
    queryFn: () => api.cleanup.getMyCleanupAssignment(eventId!),
    enabled: eventId !== null,
  });
  const assignmentId = query.data?.assignment.id ?? null;

  const writeAssignment = (assignment: CleanupAssignment) =>
    queryClient.setQueryData<MyCleanupAssignment | null>(key, (prev) => (prev ? { ...prev, assignment } : prev));

  const checklist = useMutation({
    mutationFn: (state: Record<string, boolean>) => api.cleanup.updateCleanupChecklist(assignmentId!, state),
    onMutate: async (state) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<MyCleanupAssignment | null>(key);
      if (previous) writeAssignment({ ...previous.assignment, checklist_state: state });
      return { previous };
    },
    onError: (_e, _s, context) => {
      if (context) queryClient.setQueryData(key, context.previous);
    },
    onSuccess: writeAssignment,
  });

  const photo = useMutation({
    mutationFn: ({ kind, file }: { kind: CleanupPhotoKind; file: UploadFile }) =>
      api.cleanup.uploadCleanupPhoto(assignmentId!, kind, file),
    onSuccess: writeAssignment,
  });

  const done = useMutation({
    mutationFn: () => api.cleanup.markAssignmentDone(assignmentId!),
    onSuccess: writeAssignment,
  });

  return { query, checklist, photo, done };
}
