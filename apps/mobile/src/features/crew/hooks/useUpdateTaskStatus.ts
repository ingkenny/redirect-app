import type { Task, TaskStatus } from '@redirect/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';
import { useSession } from '@/lib/session';
import { crewKeys } from './keys';

/** Changes a task's status and updates the cached task list (Now and Tasks read the same cache). */
export function useUpdateTaskStatus() {
  const { eventId } = useSession();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ taskId, status }: { taskId: string; status: TaskStatus }) =>
      api.crew.updateTaskStatus(taskId, status),
    onSuccess: (updated) => {
      queryClient.setQueryData<Task[]>(crewKeys.tasks(eventId ?? ''), (prev) =>
        prev?.map((task) => (task.id === updated.id ? updated : task)),
      );
    },
  });
}
