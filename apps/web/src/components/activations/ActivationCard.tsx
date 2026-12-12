'use client';
import { MapPin, Store, TicketPercent } from 'lucide-react';
import { QUEUE_LEVELS, type Activation, type CrewMember, type OfferStats, type QueueLevel } from '@redirect/shared';
import { OFFER_STATE, offerState } from '@/components/offers/CouponCard';
import { Select } from '@/components/ui/Field';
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

/** Brand activation: live queue level, the seller who runs it and the coupons they publish. */
export function ActivationCard({
  activation: a,
  place,
  now,
  selected,
  saving,
  onSelect,
  onQueue,
  sellers,
  offers,
  savingSeller,
  onSeller,
}: {
  activation: Activation;
  place: string | null;
  now: number;
  selected: boolean;
  saving: boolean;
  onSelect: () => void;
  onQueue: (level: QueueLevel) => void;
  /** Members with the seller role, for the picker. */
  sellers: CrewMember[];
  /** This stand's offers with activated / used counts. */
  offers: OfferStats[];
  savingSeller: boolean;
  onSeller: (sellerId: string | null) => void;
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
        <div className="flex flex-wrap items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-muted uppercase">
            <Store className="size-3.5" aria-hidden /> Seller
          </span>
          <Select
            aria-label={`Seller who runs ${a.title}`}
            value={a.seller_id ?? ''}
            disabled={savingSeller}
            onChange={(e) => onSeller(e.target.value || null)}
            className="h-8 max-w-56 text-sm"
          >
            <option value="">No seller</option>
            {sellers.map((m) => (
              <option key={m.profile.id} value={m.profile.id}>
                {m.profile.display_name}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5 border-t border-line/50 pt-3">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-muted uppercase">
            <TicketPercent className="size-3.5" aria-hidden /> Coupons
          </p>
          {offers.length ? (
            <ul className="space-y-1.5">
              {offers.map(({ offer: o, claimed, redeemed }) => {
                const st = OFFER_STATE[offerState(o, now, claimed)];
                return (
                  <li key={o.id} className="flex items-center gap-2 rounded-xl bg-night/60 px-3 py-2 text-xs ring-1 ring-line/40">
                    <span className="font-display w-16 shrink-0 text-lg leading-none text-magenta">{o.value_label}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-ink" title={o.title}>
                        {o.title}
                      </span>
                      <span className="block text-dim tabular-nums">
                        {claimed}
                        {o.max_claims ? ` of ${o.max_claims}` : ''} activated · {redeemed} used
                      </span>
                    </span>
                    <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: st.color }} title={st.label} />
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-xs text-dim">{a.seller_id ? 'No coupons yet. The seller adds them from their dashboard.' : 'Pick a seller so they can publish coupons.'}</p>
          )}
        </div>
      </div>
    </article>
  );
}
