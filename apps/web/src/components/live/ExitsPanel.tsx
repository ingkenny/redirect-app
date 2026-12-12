'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { ExitWithStatus } from '@redirect/shared';
import { api } from '@/lib/api';
import { useEvent } from '@/lib/event-context';
import { errorMessage, QUEUE_META, timeAgo } from '@/lib/format';
import { keys } from '@/lib/keys';
import { useExits } from '@/lib/queries';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState, QueryState } from '@/components/ui/States';

/** Every exit gate with its live queue; the organizer can open or close a gate. */
export function ExitsPanel() {
  const { event } = useEvent();
  const qc = useQueryClient();
  const exitsQ = useExits();
  const toggle = useMutation({
    mutationFn: ({ poi, gate }: ExitWithStatus) => api.exits.updateGateStatus(poi.id, { is_open: !gate.is_open }),
    onSuccess: (gate) => {
      qc.invalidateQueries({ queryKey: keys.exits(event.id) });
      toast.success(gate.is_open ? 'Gate opened' : 'Gate closed');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <QueryState query={exitsQ} loadingLabel="Loading gates…">
      {(exits) =>
        exits.length === 0 ? (
          <EmptyState title="No exit gates yet">Add points of kind “Exit” in the map editor.</EmptyState>
        ) : (
          <ul className="space-y-3">
            {exits.map((x) => {
              const lvl = QUEUE_META[x.gate.queue_level];
              const open = x.gate.is_open;
              return (
                <li key={x.poi.id} className="rounded-xl border border-line/60 bg-night/60 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{x.poi.name}</p>
                      <p className="text-xs text-dim">Updated {timeAgo(x.gate.updated_at)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {open ? <Badge tone={lvl.tone}>{lvl.label}</Badge> : <Badge>Closed</Badge>}
                      <Button size="sm" variant={open ? 'danger' : 'secondary'} loading={toggle.isPending && toggle.variables?.poi.id === x.poi.id} onClick={() => toggle.mutate(x)}>
                        {open ? 'Close' : 'Open'}
                      </Button>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-raised">
                      <div className="h-full rounded-full transition-all duration-700" style={{ width: open ? lvl.width : '0%', background: lvl.color }} />
                    </div>
                    <span className="w-16 text-right text-sm font-semibold tabular-nums">{open ? `${x.gate.wait_min} min` : '—'}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        )
      }
    </QueryState>
  );
}
