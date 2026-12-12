'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type Gate } from '@/lib/api';

const LEVEL = {
  low: { label: 'Free', bar: 'w-1/3 bg-emerald-400' },
  medium: { label: 'Busy', bar: 'w-2/3 bg-amber-400' },
  high: { label: 'Packed', bar: 'w-full bg-red-500' },
} as const;

export function ExitsPanel({ eventId }: { eventId: string }) {
  const qc = useQueryClient();
  const {
    data: exits = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ['admin', 'exits', eventId],
    queryFn: async (): Promise<Gate[]> => (api.exits ? api.exits.listExits(eventId) : []),
  });
  const toggle = useMutation({
    mutationFn: async (g: Gate) =>
      api.exits?.updateGateStatus(g.poi.id, {
        isOpen: !g.status.is_open,
        queueLevel: g.status.queue_level,
        waitMin: g.status.wait_min,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'exits', eventId] }),
  });

  if (isLoading) return <p className="text-zinc-400">Loading gates…</p>;
  if (error)
    return <p className="text-red-400">Could not load gates: {(error as Error).message}</p>;
  if (!exits.length)
    return (
      <p className="text-zinc-400">No exit gates yet. Add POIs of kind “exit” in the map editor.</p>
    );

  return (
    <ul className="space-y-3">
      {exits.map((g: Gate) => {
        const lvl = LEVEL[g.status.queue_level];
        return (
          <li key={g.poi.id} className="rounded-xl border border-zinc-800 p-4">
            <div className="flex items-center justify-between">
              <span className="font-medium">{g.poi.name}</span>
              <button
                onClick={() => toggle.mutate(g)}
                className="rounded-md bg-zinc-800 px-3 py-1 text-sm"
              >
                {g.status.is_open ? 'Close gate' : 'Open gate'}
              </button>
            </div>
            <div className="mt-3 h-2 rounded bg-zinc-800">
              <div className={`h-2 rounded ${lvl.bar}`} />
            </div>
            <p className="mt-2 text-sm text-zinc-400">
              {g.status.is_open ? `${lvl.label} · about ${g.status.wait_min} min` : 'Closed'}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
