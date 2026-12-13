'use client';
import type { ReactNode } from 'react';
import { Clock } from 'lucide-react';
import type { Offer } from '@redirect/shared';
import { clock } from '@/lib/format';
import type { Tone } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';

export type OfferState = 'live' | 'scheduled' | 'ended' | 'paused' | 'sold_out';

export const OFFER_STATE: Record<OfferState, { label: string; tone: Tone; color: string }> = {
  live: { label: 'Live', tone: 'ok', color: '#39FF14' },
  scheduled: { label: 'Scheduled', tone: 'info', color: '#1EC8FF' },
  paused: { label: 'Paused', tone: 'neutral', color: '#6B5C99' },
  sold_out: { label: 'All claimed', tone: 'warn', color: '#FFC53D' },
  ended: { label: 'Ended', tone: 'neutral', color: '#6B5C99' },
};

export function offerState(o: Offer, now: number, claimed = 0): OfferState {
  if (!o.is_active) return 'paused';
  if (new Date(o.ends_at).getTime() <= now) return 'ended';
  if (o.max_claims !== null && claimed >= o.max_claims) return 'sold_out';
  if (new Date(o.starts_at).getTime() > now) return 'scheduled';
  return 'live';
}

/**
 * A coupon as fans see it: a colored stub with the big value, a perforated edge,
 * then the offer. `footer` holds the seller's stats and actions.
 */
export function CouponCard({
  offer,
  stand,
  state,
  footer,
  compact = false,
}: {
  offer: Pick<Offer, 'title' | 'description' | 'value_label' | 'image_path' | 'starts_at' | 'ends_at'>;
  stand: string;
  state?: OfferState;
  footer?: ReactNode;
  compact?: boolean;
}) {
  const meta = state ? OFFER_STATE[state] : null;
  const dim = state === 'ended' || state === 'paused';
  return (
    <div className={`flex overflow-hidden rounded-2xl bg-night/70 ring-1 ring-line/60 transition duration-300 ease-out hover:-translate-y-1 hover:scale-[1.02] hover:ring-white/25 hover:shadow-[0_24px_48px_-20px_rgb(5_2_16/0.95)] motion-reduce:hover:transform-none ${dim ? 'opacity-60' : ''}`}>
      <div
        className={`relative flex shrink-0 flex-col items-center justify-center px-3 text-center ${compact ? 'w-28' : 'w-36'}`}
        style={{ background: 'linear-gradient(160deg, #FF2BD6, #6A2BD9)' }}
      >
        <span className={`font-display leading-none text-white ${compact ? 'text-3xl' : 'text-4xl'}`} style={{ textShadow: '0 0 18px #ffffff66' }}>
          {offer.value_label || '—'}
        </span>
        <span className="mt-1 line-clamp-2 text-[10px] font-bold tracking-wider text-white/80 uppercase">{stand}</span>
        {/* Perforation between the stub and the body, with half-circle notches. */}
        <span aria-hidden className="absolute top-0 right-0 h-full border-r-2 border-dashed border-night/70" />
        <span aria-hidden className="absolute -top-2 -right-2 size-4 rounded-full bg-panel" />
        <span aria-hidden className="absolute -right-2 -bottom-2 size-4 rounded-full bg-panel" />
      </div>
      <div className="min-w-0 flex-1 space-y-2 p-4">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-ink">{offer.title || 'Untitled offer'}</p>
            {offer.description && !compact && <p className="mt-0.5 text-sm text-muted">{offer.description}</p>}
          </div>
          {offer.image_path && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={offer.image_path} alt="" className="size-14 shrink-0 rounded-xl object-cover ring-1 ring-line" />
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-dim">
          <Clock className="size-3.5" aria-hidden />
          <span className="tabular-nums">
            {clock(offer.starts_at)} – {clock(offer.ends_at)}
          </span>
          {meta && <Badge tone={meta.tone}>{meta.label}</Badge>}
        </div>
        {footer}
      </div>
    </div>
  );
}
