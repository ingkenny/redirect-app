import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';

/** Lead hands a task to another team member; refreshes task lists and team counts. */
export function useReassignTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, assigneeId }: { taskId: string; assigneeId: string }) =>
      api.crew.reassignTask(taskId, assigneeId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['crew', 'tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['crew', 'team'] });
    },
  });
}
