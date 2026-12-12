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
import { WaitDelta } from '@/components/exits/WaitDelta';
import { useRecentChanges } from '@/lib/use-recent-changes';

/** Every exit gate with its live queue; the organizer can open or close a gate. */
export function ExitsPanel() {
  const { event } = useEvent();
  const qc = useQueryClient();
  const exitsQ = useExits();
  const waitChanges = useRecentChanges(exitsQ.data, (x) => x.poi.id, (x) => x.gate.wait_min);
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
          <ul className="grid gap-3 lg:grid-cols-3">
            {exits.map((x) => {
              const lvl = QUEUE_META[x.gate.queue_level];
              const open = x.gate.is_open;
              return (
                <li key={x.poi.id} className={`rounded-2xl border-[1.5px] bg-night/60 p-4 ${open ? 'border-line/60' : 'border-line/30 opacity-70'}`}>
                  {/* Schedule-poster row: "12 MIN • EXIT A" */}
                  <p className="font-display text-2xl">
                    <span key={x.gate.wait_min} className={waitChanges.has(x.poi.id) ? 'wait-flash inline-block' : undefined} style={{ color: open ? lvl.color : '#A08FD6' }}>
                      {open ? `${x.gate.wait_min} min` : 'Closed'}
                    </span>
                    <span className="mx-2 text-magenta">•</span>
                    <span className="text-ink">{x.poi.name}</span>
                    {open && <WaitDelta change={waitChanges.get(x.poi.id)} />}
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <p className="text-xs text-dim">Updated {timeAgo(x.gate.updated_at)}</p>
                    <div className="flex items-center gap-2">
                      {open ? <Badge tone={lvl.tone}>{lvl.label}</Badge> : <Badge>Closed</Badge>}
                      <Button size="sm" variant={open ? 'danger' : 'secondary'} loading={toggle.isPending && toggle.variables?.poi.id === x.poi.id} onClick={() => toggle.mutate(x)}>
                        {open ? 'Close' : 'Open'}
                      </Button>
                    </div>
                  </div>
                  <div className="mt-3 h-3 overflow-hidden rounded-full bg-raised/80 ring-1 ring-line/50">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: open ? lvl.width : '0%', background: lvl.color, boxShadow: `0 0 12px ${lvl.color}` }}
                    />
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
