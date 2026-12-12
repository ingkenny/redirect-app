'use client';
import { Check, Play, TimerReset } from 'lucide-react';
import { minutesUntil, withDelay, type Artist, type Performance, type Poi } from '@redirect/shared';
import { clock } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { ArtistAvatar } from './ArtistAvatar';
import { DELAY_STEP, type usePerformanceActions } from './usePerformanceActions';

/** One card per stage: what is playing now (with time left) and what is next. */
export function NowOnStage({
  stages,
  stageColor,
  performances,
  artists,
  now,
  actions,
}: {
  stages: Poi[];
  stageColor: (stageId: string) => string;
  performances: Performance[];
  artists: Map<string, Artist>;
  now: number;
  actions: ReturnType<typeof usePerformanceActions>;
}) {
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {stages.map((stage) => {
        const color = stageColor(stage.id);
        const sets = performances.filter((p) => p.stage_poi_id === stage.id);
        const live = sets.find((p) => p.status === 'live');
        const next = sets
          .filter((p) => p.id !== live?.id && (p.status === 'scheduled' || p.status === 'delayed') && new Date(withDelay(p).ends_at).getTime() > now)
          .sort((a, b) => withDelay(a).starts_at.localeCompare(withDelay(b).starts_at))[0];
        return (
          <section key={stage.id} className="poster-panel overflow-hidden rounded-3xl">
            <div aria-hidden className="h-1.5" style={{ background: color, boxShadow: `0 0 18px ${color}` }} />
            <div className="space-y-4 px-5 pt-4 pb-5">
              <h3 className="tri font-display text-2xl" style={{ color }}>
                {stage.name}
              </h3>
              {live ? <LiveSet p={live} artist={artists.get(live.artist_id)} color={color} now={now} actions={actions} /> : <p className="text-sm text-dim">Nothing playing right now.</p>}
              {next && <NextSet p={next} artist={artists.get(next.artist_id)} color={color} now={now} actions={actions} />}
            </div>
          </section>
        );
      })}
    </div>
  );
}

type SetProps = { p: Performance; artist: Artist | undefined; color: string; now: number; actions: ReturnType<typeof usePerformanceActions> };

function LiveSet({ p, artist, color, now, actions }: SetProps) {
  const s = withDelay(p);
  const start = new Date(s.starts_at).getTime();
  const end = new Date(s.ends_at).getTime();
  const pct = Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
  const left = Math.max(0, minutesUntil(s.ends_at, now));
  const name = artist?.name ?? 'Unknown artist';
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <ArtistAvatar artist={artist} color={color} size={56} />
        <div className="min-w-0">
          <p className="text-[11px] font-bold tracking-widest text-neon uppercase">● Live now</p>
          <p className="font-display truncate text-3xl leading-tight">{name}</p>
          <p className="text-xs text-dim">
            {clock(s.starts_at)}–{clock(s.ends_at)} · {left} min left
          </p>
        </div>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-night">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
      </div>
      <Button size="sm" disabled={actions.pendingId === p.id} onClick={() => actions.done(p, name)}>
        <Check className="size-3.5" /> End set
      </Button>
    </div>
  );
}

function NextSet({ p, artist, color, now, actions }: SetProps) {
  const s = withDelay(p);
  const inMin = minutesUntil(s.starts_at, now);
  const name = artist?.name ?? 'Unknown artist';
  const busy = actions.pendingId === p.id;
  return (
    <div className="space-y-3 rounded-2xl border border-line/60 bg-night/50 p-3">
      <div className="flex items-center gap-3">
        <ArtistAvatar artist={artist} color={color} size={36} />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold tracking-widest text-dim uppercase">
            Next · {inMin > 0 ? `in ${inMin} min` : 'due now'}
            {p.delay_min > 0 && <span className="text-warn"> · +{p.delay_min} min late</span>}
          </p>
          <p className="font-display truncate text-xl">{name}</p>
        </div>
        <span className="font-display text-xl text-neon tabular-nums">{clock(s.starts_at)}</span>
      </div>
      <div className="flex gap-1.5">
        <Button size="sm" variant="primary" disabled={busy} onClick={() => actions.goLive(p, name)}>
          <Play className="size-3.5" /> Live now
        </Button>
        <Button size="sm" disabled={busy} onClick={() => actions.delay(p, name)}>
          <TimerReset className="size-3.5" /> +{DELAY_STEP} min
        </Button>
      </div>
    </div>
  );
}
