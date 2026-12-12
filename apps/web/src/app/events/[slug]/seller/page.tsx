'use client';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Eye, EyeOff, Pencil, Plus, Store, TicketPercent } from 'lucide-react';
import type { Offer, OfferInput } from '@redirect/shared';
import { api } from '@/lib/api';
import { useEvent } from '@/lib/event-context';
import { errorMessage } from '@/lib/format';
import { keys } from '@/lib/keys';
import { useMyOffers, useOfferStats, useSellerStands } from '@/lib/seller';
import { useNow } from '@/lib/use-now';
import { CouponCard, offerState } from '@/components/offers/CouponCard';
import { OfferDialog } from '@/components/offers/OfferDialog';
import { BigStat } from '@/components/ui/BigStat';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, QueryState } from '@/components/ui/States';

export default function SellerOffersPage() {
  const { event } = useEvent();
  const qc = useQueryClient();
  const now = useNow(30_000);
  const standsQ = useSellerStands();
  const offersQ = useMyOffers();
  const stats = new Map((useOfferStats().data ?? []).map((s) => [s.offer.id, s]));
  const stands = standsQ.data ?? [];

  const [dialog, setDialog] = useState<{ offer: Offer | null } | null>(null);
  const [deleting, setDeleting] = useState<Offer | null>(null);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: keys.myOffers(event.id) });
    qc.invalidateQueries({ queryKey: keys.offerStats(event.id) });
  };

  const save = useMutation({
    mutationFn: (input: OfferInput) => api.offers.upsertOffer(input),
    onSuccess: (o, input) => {
      refresh();
      setDialog(null);
      toast.success(input.id ? `“${o.title}” saved.` : `“${o.title}” is published. Fans see it in Activations.`);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  // Pause / resume straight from the card: the upsert replaces the row, so send every field.
  const toggle = useMutation({
    mutationFn: (o: Offer) =>
      api.offers.upsertOffer({
        id: o.id,
        event_id: o.event_id,
        activation_id: o.activation_id,
        title: o.title,
        description: o.description,
        value_label: o.value_label,
        image_path: o.image_path,
        starts_at: o.starts_at,
        ends_at: o.ends_at,
        max_claims: o.max_claims,
        is_active: !o.is_active,
      }),
    onSuccess: (o) => {
      refresh();
      toast.success(o.is_active ? `“${o.title}” is visible again.` : `“${o.title}” is hidden from fans. Activated coupons still work.`);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const remove = useMutation({
    mutationFn: (o: Offer) => api.offers.deleteOffer(o.id),
    onSuccess: () => {
      refresh();
      setDeleting(null);
      setDialog(null);
      toast.success('Offer deleted.');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const offers = offersQ.data ?? [];
  const totals = [...stats.values()].reduce((t, s) => ({ claimed: t.claimed + s.claimed, redeemed: t.redeemed + s.redeemed }), { claimed: 0, redeemed: 0 });
  const live = offers.filter((o) => offerState(o, now, stats.get(o.id)?.claimed) === 'live').length;
  const noStand = !standsQ.isLoading && stands.length === 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={stands.length ? stands.map((s) => s.brand).filter((b, i, a) => a.indexOf(b) === i).join(' · ') : 'Seller'}
        title="Offers"
        subtitle="Coupons for your stand. Fans activate them in the Activations tab and show you a 6-character code."
        actions={
          <div className="flex items-end gap-6">
            <BigStat value={live} label="live now" color="#39FF14" />
            <BigStat value={totals.claimed} label="activated" color="#FF2BD6" />
            <BigStat value={totals.redeemed} label="used" color="#1EC8FF" />
            <Button variant="primary" onClick={() => setDialog({ offer: null })} disabled={noStand}>
              <Plus className="size-4" /> New offer
            </Button>
          </div>
        }
      />

      {noStand ? (
        <Card className="p-6">
          <EmptyState title="No stand yet" icon={<Store className="size-8" />}>
            The organizers link you to your stand in Activations. Then you can publish offers here.
          </EmptyState>
        </Card>
      ) : (
        <QueryState query={offersQ} loadingLabel="Loading offers…">
          {(list) =>
            !list.length ? (
              <Card className="p-6">
                <EmptyState title="No offers yet" icon={<TicketPercent className="size-8" />}>
                  Publish your first coupon: a discount, a freebie or a 2 for 1.
                </EmptyState>
              </Card>
            ) : (
              <div className="space-y-6">
                {stands.map((stand) => {
                  const mine = list.filter((o) => o.activation_id === stand.id);
                  return (
                    <Card key={stand.id}>
                      <CardHeader title={stand.title} subtitle={`${stand.brand} · ${mine.length} offer${mine.length === 1 ? '' : 's'}`} icon={<Store className="size-4" />} />
                      <div className="grid gap-4 px-6 pb-6 lg:grid-cols-2">
                        {mine.map((o) => {
                          const s = stats.get(o.id);
                          const claimed = s?.claimed ?? 0;
                          const redeemed = s?.redeemed ?? 0;
                          const cap = o.max_claims;
                          return (
                            <CouponCard
                              key={o.id}
                              offer={o}
                              stand={stand.brand}
                              state={offerState(o, now, claimed)}
                              footer={
                                <div className="space-y-2 pt-1">
                                  <div className="flex items-center justify-between text-xs">
                                    <span className="text-muted">
                                      <b className="text-magenta tabular-nums">{claimed}</b> activated{cap ? ` of ${cap}` : ''} ·{' '}
                                      <b className="text-info tabular-nums">{redeemed}</b> used
                                    </span>
                                  </div>
                                  <div className="relative h-2 overflow-hidden rounded-full bg-raised/80 ring-1 ring-line/50">
                                    <div
                                      className="absolute inset-y-0 left-0 rounded-full bg-magenta/70 transition-all duration-700"
                                      style={{ width: `${cap ? Math.min(100, (claimed / cap) * 100) : claimed ? 100 : 0}%` }}
                                    />
                                    <div
                                      className="absolute inset-y-0 left-0 rounded-full bg-info transition-all duration-700"
                                      style={{ width: `${cap ? Math.min(100, (redeemed / cap) * 100) : claimed ? (redeemed / claimed) * 100 : 0}%` }}
                                    />
                                  </div>
                                  <div className="flex justify-end gap-1">
                                    <Button size="sm" variant="ghost" loading={toggle.isPending && toggle.variables?.id === o.id} onClick={() => toggle.mutate(o)}>
                                      {o.is_active ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                                      {o.is_active ? 'Hide' : 'Show'}
                                    </Button>
                                    <Button size="sm" variant="ghost" onClick={() => setDialog({ offer: o })}>
                                      <Pencil className="size-3.5" /> Edit
                                    </Button>
                                  </div>
                                </div>
                              }
                            />
                          );
                        })}
                        {!mine.length && <p className="text-sm text-dim">No offers for this stand yet.</p>}
                      </div>
                    </Card>
                  );
                })}
              </div>
            )
          }
        </QueryState>
      )}

      <OfferDialog
        open={!!dialog}
        eventId={event.id}
        stands={stands}
        offer={dialog?.offer ?? null}
        saving={save.isPending}
        onSave={(input) => save.mutate(input)}
        onDelete={dialog?.offer ? () => setDeleting(dialog.offer) : undefined}
        onClose={() => setDialog(null)}
      />
      <ConfirmDialog
        open={!!deleting}
        title={`Delete “${deleting?.title ?? 'this offer'}”?`}
        description="Coupons fans already activated are deleted too and stop working. To stop new activations only, hide it instead."
        confirmLabel="Delete"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting)}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
