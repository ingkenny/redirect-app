'use client';
import { MapPin } from 'lucide-react';
import { QUEUE_LEVELS, type Activation, type QueueLevel } from '@redirect/shared';
import { clock, QUEUE_META } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Segmented } from '@/components/ui/Segmented';

type Phase = 'open' | 'soon' | 'closed';

export function activationPhase(a: Activation, now: number): Phase {
  if (new Date(a.ends_at).getTime() <= now) return 'closed';
  if (new Date(a.starts_at).getTime() > now) return 'soon';
  return 'open';
}

const PHASE_BADGE: Record<Phase, { label: string; tone: 'ok' | 'neutral' | 'info' }> = {
  open: { label: 'Open now', tone: 'ok' },
  soon: { label: 'Opens later', tone: 'info' },
  closed: { label: 'Closed', tone: 'neutral' },
};

/** Brand activation with its live queue level, changeable in one click. */
export function ActivationCard({
  activation: a,
  place,
  now,
  selected,
  saving,
  onSelect,
  onQueue,
}: {
  activation: Activation;
  place: string | null;
  now: number;
  selected: boolean;
  saving: boolean;
  onSelect: () => void;
  onQueue: (level: QueueLevel) => void;
}) {
  const phase = activationPhase(a, now);
  const q = QUEUE_META[a.queue_level];
  return (
    <article
      onClick={onSelect}
      className={`poster-panel cursor-pointer overflow-hidden rounded-3xl transition ${selected ? 'ring-2 ring-ink' : 'hover:ring-1 hover:ring-dim'} ${phase === 'closed' ? 'opacity-60' : ''}`}
    >
      <div aria-hidden className="h-1.5" style={{ background: phase === 'closed' ? '#3a2f63' : q.color, boxShadow: phase === 'closed' ? undefined : `0 0 16px ${q.color}` }} />
      <div className="space-y-3 px-5 pt-4 pb-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-widest text-magenta uppercase">{a.brand}</p>
            <h3 className="font-display truncate text-2xl leading-tight">{a.title}</h3>
          </div>
          <Badge tone={PHASE_BADGE[phase].tone}>{PHASE_BADGE[phase].label}</Badge>
        </div>
        <p className="text-sm text-muted">
          <span className="font-display text-lg text-neon tabular-nums">
            {clock(a.starts_at)}–{clock(a.ends_at)}
          </span>
          {place && (
            <span className="ml-2 inline-flex items-center gap-1 text-xs text-dim">
              <MapPin className="size-3.5" /> {place}
            </span>
          )}
        </p>
        {a.description && <p className="line-clamp-2 text-sm text-dim">{a.description}</p>}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/50 pt-3" onClick={(e) => e.stopPropagation()}>
          <span className="text-xs font-bold tracking-wider text-muted uppercase">Queue</span>
          <Segmented
            size="sm"
            label={`Queue at ${a.title}`}
            value={a.queue_level}
            disabled={saving}
            onChange={onQueue}
            options={QUEUE_LEVELS.map((l) => ({ value: l, label: QUEUE_META[l].label, color: QUEUE_META[l].color }))}
          />
        </div>
      </div>
    </article>
  );
}
