'use client';
import { Gauge } from 'lucide-react';
import { setAutopilot, useAutopilot } from '@/lib/autopilot';
import { useEvent } from '@/lib/event-context';
import { useNow } from '@/lib/use-now';
import { Toggle } from '@/components/ui/Field';

/** Switch for the crowd + queue estimates, with when they last ran. */
export function AutopilotToggle() {
  const { event } = useEvent();
  const { on, lastRun } = useAutopilot(event.id);
  const now = useNow(2_000);
  const ago = lastRun ? Math.max(0, Math.round((now - lastRun) / 1000)) : null;

  return (
    <div className="flex items-center gap-3 rounded-full bg-night/60 py-1.5 pr-4 pl-3 ring-1 ring-line/60">
      <Gauge className={`size-4 ${on ? 'text-neon' : 'text-dim'}`} aria-hidden />
      <Toggle
        checked={on}
        onChange={(v) => setAutopilot(event.id, v)}
        label={
          <span className="text-xs leading-tight">
            <span className="block font-semibold text-ink">Auto crowd & queues</span>
            <span className="block text-dim">
              {on ? (ago === null ? 'Estimates every 10 s · hand changes kept 5 min' : `Updated ${ago}s ago · every 10 s`) : 'Off: only hand changes'}
            </span>
          </span>
        }
      />
    </div>
  );
}
