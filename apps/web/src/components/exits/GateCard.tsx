'use client';
import { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { QUEUE_LEVELS, type ExitWithStatus, type GateStatusInput, type QueueLevel } from '@redirect/shared';
import { QUEUE_META, timeAgo } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Segmented';
import type { RecentChange } from '@/lib/use-recent-changes';
import { WaitDelta } from './WaitDelta';

const MAX_WAIT = 180;
const clampWait = (n: number) => Math.min(MAX_WAIT, Math.max(0, Math.round(n)));

/** One exit gate: open / close, queue level and waiting minutes. Sends only what changed. */
export function GateCard({
  exit,
  selected,
  recommended,
  saving,
  change,
  onSelect,
  onChange,
}: {
  exit: ExitWithStatus;
  selected: boolean;
  recommended: boolean;
  saving: boolean;
  /** Set for a few seconds after the wait changed (autopilot or staff), to flash it. */
  change?: RecentChange;
  onSelect: () => void;
  onChange: (patch: GateStatusInput) => void;
}) {
  const { poi, gate } = exit;
  const open = gate.is_open;
  const lvl = QUEUE_META[gate.queue_level];
  // Typed minutes are saved on blur / Enter, not on every keystroke.
  const [wait, setWait] = useState(String(gate.wait_min));
  useEffect(() => setWait(String(gate.wait_min)), [gate.wait_min]);

  function commitWait(value: number) {
    const next = clampWait(value);
    setWait(String(next));
    if (next !== gate.wait_min) onChange({ wait_min: next });
  }

  return (
    <article
      onClick={onSelect}
      className={`cursor-pointer rounded-2xl border bg-night/60 p-5 transition duration-300 ease-out hover:-translate-y-1 hover:scale-[1.02] hover:shadow-[0_24px_48px_-20px_rgb(5_2_16/0.95)] motion-reduce:hover:transform-none ${
        selected ? 'border-ink shadow-[0_0_30px_-10px] shadow-ink' : open ? 'border-line/60 hover:border-dim' : 'border-line/30'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-3xl leading-none">
            <span
              key={gate.wait_min}
              className={change ? 'wait-flash inline-block' : undefined}
              style={{ color: open ? lvl.color : '#A08FD6', textShadow: open ? `0 0 16px ${lvl.color}90` : undefined }}
            >
              {open ? `${gate.wait_min} min` : 'Closed'}
            </span>
            <span className="mx-2 text-magenta">•</span>
            <span className="text-ink">{poi.name}</span>
            {open && <WaitDelta change={change} />}
          </p>
          <p className="mt-2 text-xs text-dim">Updated {timeAgo(gate.updated_at)}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          {open ? <Badge tone={lvl.tone}>{lvl.label}</Badge> : <Badge>Closed</Badge>}
          {recommended && <Badge tone="accent">Recommended</Badge>}
        </div>
      </div>

      <div className="mt-4 h-3 overflow-hidden rounded-full bg-raised/80 ring-1 ring-line/50">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: open ? lvl.width : '0%', background: lvl.color, boxShadow: `0 0 12px ${lvl.color}` }}
        />
      </div>

      {/* Controls: clicks here must not toggle the selection. */}
      <div className="mt-4 flex flex-wrap items-center gap-3" onClick={(e) => e.stopPropagation()}>
        <Button size="sm" variant={open ? 'danger' : 'primary'} loading={saving} onClick={() => onChange({ is_open: !open })}>
          {open ? 'Close gate' : 'Open gate'}
        </Button>
        <Segmented<QueueLevel>
          size="sm"
          label="Queue"
          disabled={!open || saving}
          value={gate.queue_level}
          options={QUEUE_LEVELS.map((l) => ({ value: l, label: QUEUE_META[l].label, color: QUEUE_META[l].color }))}
          onChange={(level) => onChange({ queue_level: level })}
        />
        <div className="ml-auto flex items-center gap-1">
          <Button size="sm" variant="ghost" aria-label="5 minutes less" disabled={!open || saving} onClick={() => commitWait(gate.wait_min - 5)}>
            <Minus className="size-3.5" />
          </Button>
          <div className="w-16">
            <input
              aria-label={`Waiting minutes at ${poi.name}`}
              inputMode="numeric"
              disabled={!open || saving}
              value={wait}
              onChange={(e) => setWait(e.target.value.replace(/\D/g, ''))}
              onBlur={() => commitWait(Number(wait || 0))}
              onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
              className="h-8 w-full rounded-full bg-raised/80 text-center text-sm font-bold tabular-nums text-ink ring-1 ring-line outline-none focus:ring-neon disabled:opacity-50"
            />
          </div>
          <Button size="sm" variant="ghost" aria-label="5 minutes more" disabled={!open || saving} onClick={() => commitWait(gate.wait_min + 5)}>
            <Plus className="size-3.5" />
          </Button>
          <span className="text-xs text-dim">min</span>
        </div>
      </div>
    </article>
  );
}
