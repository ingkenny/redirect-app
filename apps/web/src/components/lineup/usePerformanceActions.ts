'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { Performance, PerformanceStatusInput } from '@redirect/shared';
import { api } from '@/lib/api';
import { useEvent } from '@/lib/event-context';
import { errorMessage } from '@/lib/format';
import { keys } from '@/lib/keys';

/** Delay steps offered next to every set. */
export const DELAY_STEP = 15;

/**
 * One mutation for every quick action on a set. The api rule: 'delayed' without
 * delay_min keeps the current delay, any other status without delay_min clears it.
 */
export function usePerformanceActions() {
  const { event } = useEvent();
  const qc = useQueryClient();

  const m = useMutation({
    mutationFn: ({ id, input }: { id: string; input: PerformanceStatusInput; message: string }) => api.lineup.updatePerformanceStatus(id, input),
    onSuccess: (p, { message }) => {
      qc.setQueryData<Performance[]>(keys.performances(event.id), (list) => list?.map((x) => (x.id === p.id ? p : x)));
      qc.invalidateQueries({ queryKey: keys.performances(event.id) });
      toast.success(message);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return {
    pendingId: m.isPending ? m.variables?.id : undefined,
    // A delayed set that starts now keeps its delay, so its times stay right.
    goLive: (p: Performance, name: string) => m.mutate({ id: p.id, input: { status: 'live', delay_min: p.delay_min }, message: `${name} is live. Fans see it now.` }),
    delay: (p: Performance, name: string, minutes = DELAY_STEP) =>
      m.mutate({
        id: p.id,
        input: { status: 'delayed', delay_min: p.delay_min + minutes },
        message: `${name} delayed to +${p.delay_min + minutes} min. Fans see the new time.`,
      }),
    done: (p: Performance, name: string) => m.mutate({ id: p.id, input: { status: 'done' }, message: `${name} marked as done` }),
    reset: (p: Performance, name: string) => m.mutate({ id: p.id, input: { status: 'scheduled', delay_min: 0 }, message: `${name} back on schedule` }),
  };
}
