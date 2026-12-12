'use client';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, type EventPhase } from '@/lib/api';

const PHASES: EventPhase[] = ['live', 'exit', 'cleanup', 'ended'];
type Phase = EventPhase;

export function PhaseSwitcher({ eventId, phase }: { eventId: string; phase: Phase }) {
  const qc = useQueryClient();
  const [pending, setPending] = useState<Phase | null>(null);
  const change = useMutation({
    mutationFn: (p: Phase) =>
      api.admin
        ? api.admin.setEventPhase(eventId, p)
        : Promise.reject(new Error('admin API not available yet')),
    onSuccess: (_data: unknown, p: Phase) => {
      qc.invalidateQueries({ queryKey: ['admin', 'event', eventId] });
      toast.success(`Phase changed to ${p}`);
      setPending(null);
    },
    onError: (e: Error) => toast.error(`Could not change phase: ${e.message}`),
  });

  return (
    <div className="flex items-center gap-1 rounded-lg bg-zinc-900 p-1">
      {PHASES.map((p) => (
        <button
          key={p}
          onClick={() => p !== phase && setPending(p)}
          className={`rounded-md px-3 py-1.5 text-sm font-medium capitalize focus-visible:outline-2 focus-visible:outline-amber-400 ${
            p === phase ? 'bg-amber-400 text-black' : 'text-zinc-400 hover:text-white'
          }`}
        >
          {p}
        </button>
      ))}
      {pending && (
        <div
          role="dialog"
          aria-modal
          className="fixed inset-0 z-50 grid place-items-center bg-black/60"
        >
          <div className="w-96 rounded-xl bg-zinc-900 p-6">
            <h2 className="text-lg font-semibold">Switch to “{pending}”?</h2>
            <p className="mt-2 text-sm text-zinc-400">
              Every phone changes its home screen right away.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                className="rounded-md px-4 py-2 text-zinc-300"
                onClick={() => setPending(null)}
              >
                Cancel
              </button>
              <button
                className="rounded-md bg-amber-400 px-4 py-2 font-medium text-black disabled:opacity-50"
                disabled={change.isPending}
                onClick={() => change.mutate(pending)}
              >
                Switch phase
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
