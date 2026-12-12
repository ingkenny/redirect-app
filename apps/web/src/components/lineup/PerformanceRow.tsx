'use client';
import Link from 'next/link';
import { Check, Megaphone, Play, RotateCcw, TimerReset } from 'lucide-react';
import { withDelay, type Artist, type Performance } from '@redirect/shared';
import { alertLink } from '@/lib/alert-link';
import { clock, PERFORMANCE_TONE, titleCase } from '@/lib/format';
import { Badge, Dot } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ArtistAvatar } from './ArtistAvatar';
import { DELAY_STEP, type usePerformanceActions } from './usePerformanceActions';

/** One set in the running order: times (with delay), artist, stage, status and quick actions. */
export function PerformanceRow({
  performance: p,
  artist,
  stageName,
  stageColor,
  slug,
  actions,
}: {
  performance: Performance;
  artist: Artist | undefined;
  stageName: string;
  stageColor: string;
  slug: string;
  actions: ReturnType<typeof usePerformanceActions>;
}) {
  const name = artist?.name ?? 'Unknown artist';
  const shifted = withDelay(p);
  const busy = actions.pendingId === p.id;
  const live = p.status === 'live';
  const done = p.status === 'done';

  return (
    <tr className={`border-t border-line/40 transition-colors ${live ? 'bg-neon/[0.06]' : ''} ${done ? 'opacity-55' : ''}`}>
      <td className="py-3 pr-4 pl-6 align-middle whitespace-nowrap">
        <span className="font-display text-2xl text-neon tabular-nums">{clock(shifted.starts_at)}</span>
        <span className="font-display text-lg text-dim tabular-nums">–{clock(shifted.ends_at)}</span>
        {p.delay_min > 0 && (
          <span className="block text-xs text-dim">
            was <s>{clock(p.starts_at)}</s> · <b className="text-warn">+{p.delay_min} min</b>
          </span>
        )}
      </td>
      <td className="py-3 pr-4 align-middle">
        <div className="flex items-center gap-3">
          <ArtistAvatar artist={artist} color={stageColor} />
          <div className="min-w-0">
            <p className="font-display truncate text-xl text-ink">{name}</p>
            <p className="truncate text-xs text-dim">
              {artist?.genre ?? 'No genre'}
              {artist?.spotify_url && (
                <>
                  {' · '}
                  <a href={artist.spotify_url} target="_blank" rel="noreferrer" className="hover:text-neon">
                    Spotify
                  </a>
                </>
              )}
              {artist?.youtube_url && (
                <>
                  {' · '}
                  <a href={artist.youtube_url} target="_blank" rel="noreferrer" className="hover:text-neon">
                    YouTube
                  </a>
                </>
              )}
            </p>
          </div>
        </div>
      </td>
      <td className="py-3 pr-4 align-middle whitespace-nowrap">
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-muted">
          <Dot color={stageColor} /> {stageName}
        </span>
      </td>
      <td className="py-3 pr-4 align-middle">
        <Badge tone={PERFORMANCE_TONE[p.status]}>
          {live && <span className="size-1.5 animate-pulse rounded-full bg-current" />}
          {p.status === 'delayed' ? `Delayed +${p.delay_min}` : titleCase(p.status)}
        </Badge>
      </td>
      <td className="py-3 pr-6 align-middle">
        <div className="flex flex-wrap justify-end gap-1.5">
          {!live && !done && (
            <Button size="sm" variant="primary" disabled={busy} onClick={() => actions.goLive(p, name)}>
              <Play className="size-3.5" /> Live now
            </Button>
          )}
          {!done && (
            <Button size="sm" disabled={busy} onClick={() => actions.delay(p, name)} title={`Push the set ${DELAY_STEP} minutes later`}>
              <TimerReset className="size-3.5" /> +{DELAY_STEP} min
            </Button>
          )}
          {live && (
            <Button size="sm" disabled={busy} onClick={() => actions.done(p, name)}>
              <Check className="size-3.5" /> Done
            </Button>
          )}
          {(p.delay_min > 0 || done || live) && (
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => actions.reset(p, name)} title="Back to the original time">
              <RotateCcw className="size-3.5" /> Reset
            </Button>
          )}
          {p.delay_min > 0 && !done && (
            <Link
              href={alertLink(slug, {
                title: `${name} starts at ${clock(shifted.starts_at)}`,
                body: `${name} on ${stageName} is running ${p.delay_min} minutes late. New start: ${clock(shifted.starts_at)}.`,
                priority: 'info',
                isPublic: true,
              })}
              title="Tell the fans with a public alert"
              className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-bold tracking-wide text-magenta uppercase ring-1 ring-magenta/50 hover:bg-magenta/15"
            >
              <Megaphone className="size-3.5" /> Announce
            </Link>
          )}
        </div>
      </td>
    </tr>
  );
}
