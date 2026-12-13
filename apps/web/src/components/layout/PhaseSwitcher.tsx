'use client';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { EVENT_PHASES, type Event, type EventPhase } from '@redirect/shared';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/format';
import { keys } from '@/lib/keys';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';

const PHASE_META: Record<EventPhase, { label: string; color: string; effect: string }> = {
  setup: {
    label: 'Setup',
    color: '#FFC53D',
    effect: 'Volunteers open straight on their setup zone and checklist. Fans see “Festival starts soon” and the line-up.',
  },
  live: {
    label: 'Live',
    color: '#39FF14',
    effect: 'Crew see their shifts, fans see the line-up and the map. Exit gates stay live all night, since people leave at different times.',
  },
  // Kept only because the shared enum still has it; no longer offered (exits are part of Live).
  exit: { label: 'Live', color: '#39FF14', effect: 'Exits are part of the Live phase.' },
  cleanup: { label: 'Cleanup', color: '#1EC8FF', effect: 'Volunteers open straight on their cleanup zone and checklist.' },
  ended: { label: 'Ended', color: '#FF2BD6', effect: 'Crew get their shift recap; fans get About Last Night once you publish it.' },
};

/** Phases offered on the dashboard. 'exit' is left out on purpose: exits run during Live. */
const PHASES = EVENT_PHASES.filter((p) => p !== 'exit');

/** setup -> live -> cleanup -> ended. Every phone switches screens when this changes. */
export function PhaseSwitcher({ event }: { event: Event }) {
  const qc = useQueryClient();
  const [pending, setPending] = useState<EventPhase | null>(null);
  // An event still on the old 'exit' phase shows as Live; picking Live moves it there for real.
  const shown: EventPhase = event.phase === 'exit' ? 'live' : event.phase;
  const change = useMutation({
    mutationFn: (p: EventPhase) => api.admin.setEventPhase(event.id, p),
    onSuccess: (updated) => {
      qc.setQueryData(keys.event(event.slug), updated);
      toast.success(`Phase is now “${PHASE_META[updated.phase].label}”. Every phone switched screens.`);
      setPending(null);
    },
    onError: (e) => toast.error(`Could not change phase: ${errorMessage(e)}`),
  });

  return (
    <>
      <div role="radiogroup" aria-label="Event phase" className="flex items-center rounded-full border-[1.5px] border-line/70 bg-night/70 p-1">
        {PHASES.map((p, i) => {
          const active = p === shown;
          const meta = PHASE_META[p];
          return (
            <div key={p} className="flex items-center">
              {i > 0 && <span aria-hidden className="tri mx-0.5 text-[10px] opacity-80" />}
              <button
                role="radio"
                aria-checked={active}
                onClick={() => p !== event.phase && setPending(p)}
                className={`rounded-full px-3 py-1 text-[11px] font-bold tracking-[0.06em] uppercase transition-colors ${active ? 'text-night' : 'text-dim hover:text-ink'}`}
                style={active ? { background: meta.color, boxShadow: `0 0 18px -4px ${meta.color}` } : undefined}
              >
                {meta.label}
              </button>
            </div>
          );
        })}
      </div>
      <Dialog
        open={!!pending}
        onClose={() => setPending(null)}
        title={pending ? `Switch to “${PHASE_META[pending].label}”?` : ''}
        description="Every crew and fan phone changes its home screen right away."
        footer={
          <>
            <Button variant="ghost" onClick={() => setPending(null)}>
              Cancel
            </Button>
            <Button variant="primary" loading={change.isPending} onClick={() => pending && change.mutate(pending)}>
              Switch phase
            </Button>
          </>
        }
      >
        {pending && (
          <p className="rounded-lg border-l-4 bg-night p-4 text-sm text-muted" style={{ borderColor: PHASE_META[pending].color }}>
            {PHASE_META[pending].effect}
          </p>
        )}
      </Dialog>
    </>
  );
}

/** Read-only phase pill for leads and staff (only organizers change the phase). */
export function PhaseBadge({ phase }: { phase: EventPhase }) {
  const meta = PHASE_META[phase];
  return (
    <span
      className="rounded-full px-3 py-1 text-[11px] font-bold tracking-[0.06em] text-night uppercase"
      style={{ background: meta.color, boxShadow: `0 0 18px -4px ${meta.color}` }}
      title="Current event phase (set by the organizers)"
    >
      {meta.label}
    </span>
  );
}
