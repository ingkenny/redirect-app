'use client';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Sparkles } from 'lucide-react';
import { QUEUE_LEVELS, type Activation, type QueueLevel } from '@redirect/shared';
import { api } from '@/lib/api';
import { useEvent } from '@/lib/event-context';
import { errorMessage, QUEUE_META } from '@/lib/format';
import { keys } from '@/lib/keys';
import { useNow } from '@/lib/use-now';
import { byId, useActivations, useMembers, usePois, useZones } from '@/lib/queries';
import { useOfferStats } from '@/lib/seller';
import { Card, CardHeader } from '@/components/ui/Card';
import { BigStat } from '@/components/ui/BigStat';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, QueryState } from '@/components/ui/States';
import { VenueCanvas } from '@/components/map/VenueCanvas';
import { ActivationCard, activationPhase } from '@/components/activations/ActivationCard';

export default function ActivationsPage() {
  const { event } = useEvent();
  const qc = useQueryClient();
  const now = useNow();
  const activationsQ = useActivations();
  const pois = usePois().data ?? [];
  const zones = useZones().data ?? [];
  const poiMap = byId(pois);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const sellers = (useMembers().data ?? []).filter((m) => m.membership.role === 'seller');
  const stats = useOfferStats().data ?? [];
  const usedTotal = stats.reduce((n, s) => n + s.redeemed, 0);

  // The upsert replaces the whole row, so send every field with the new seller.
  const setSeller = useMutation({
    mutationFn: ({ a, sellerId }: { a: Activation; sellerId: string | null }) =>
      api.admin.activations.upsert({
        id: a.id,
        event_id: a.event_id,
        brand: a.brand,
        title: a.title,
        description: a.description,
        poi_id: a.poi_id,
        starts_at: a.starts_at,
        ends_at: a.ends_at,
        queue_level: a.queue_level,
        image_url: a.image_url,
        seller_id: sellerId,
      }),
    onSuccess: (a) => {
      qc.invalidateQueries({ queryKey: keys.activations(event.id) });
      const name = sellers.find((m) => m.profile.id === a.seller_id)?.profile.display_name;
      toast.success(name ? `${name} now runs ${a.title} and can publish coupons.` : `${a.title} has no seller now.`);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  // Optimistic: the queue changes on screen at once, rolls back if the api refuses.
  const setQueue = useMutation({
    mutationFn: ({ id, level }: { id: string; level: QueueLevel }) => api.activations.updateQueueLevel(id, level),
    onMutate: ({ id, level }) => {
      const before = qc.getQueryData<Activation[]>(keys.activations(event.id));
      qc.setQueryData<Activation[]>(keys.activations(event.id), (list) => list?.map((a) => (a.id === id ? { ...a, queue_level: level } : a)));
      return { before };
    },
    onSuccess: (a) => toast.success(`${a.title}: queue set to ${QUEUE_META[a.queue_level].label}. Fans see it live.`),
    onError: (e, _, ctx) => {
      if (ctx?.before) qc.setQueryData(keys.activations(event.id), ctx.before);
      toast.error(errorMessage(e));
    },
  });

  const list = activationsQ.data ?? [];
  const open = list.filter((a) => activationPhase(a, now) === 'open');
  const packed = open.filter((a) => a.queue_level === 'high').length;
  // Several activations can share a spot: the pin shows the open one with the longest queue.
  const rank = (a: Activation) => (activationPhase(a, now) === 'open' ? 10 : 0) + QUEUE_LEVELS.indexOf(a.queue_level);
  const activationByPoi = new Map<string, Activation>();
  for (const a of list) {
    if (!a.poi_id) continue;
    const current = activationByPoi.get(a.poi_id);
    if (!current || rank(a) > rank(current)) activationByPoi.set(a.poi_id, a);
  }
  const selectedPoiId = selectedId ? (list.find((a) => a.id === selectedId)?.poi_id ?? null) : null;
  const mapPois = pois.filter((p) => activationByPoi.has(p.id));

  // Open first, then those opening later, closed last; by start time inside each group.
  const order = { open: 0, soon: 1, closed: 2 } as const;
  const sorted = [...list].sort((a, b) => order[activationPhase(a, now)] - order[activationPhase(b, now)] || a.starts_at.localeCompare(b.starts_at));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Fans"
        title="Activations"
        subtitle="Brand experiences on site. Set the queue, pick who runs each stand; sellers publish coupons fans activate in the app."
        actions={
          <div className="flex gap-6 text-right">
            <BigStat value={open.length} label="open now" color="#39FF14" />
            <BigStat value={packed} label="packed" color="#FF5A6E" />
            <BigStat value={usedTotal} label="coupons used" color="#FF2BD6" />
          </div>
        }
      />

      <QueryState query={activationsQ} loadingLabel="Loading activations…">
        {() =>
          !list.length ? (
            <Card>
              <EmptyState title="No activations yet" icon={<Sparkles className="size-7" />} />
            </Card>
          ) : (
            <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              <Card className="xl:sticky xl:top-6">
                <CardHeader title="Where they are" subtitle="Pins colored by queue · click one to find its card" icon={<Sparkles className="size-4" />} />
                <div className="px-5 pb-5">
                  <VenueCanvas
                    pois={mapPois}
                    zones={zones}
                    selectedPoiId={selectedPoiId}
                    zoneStyle={() => ({ opacity: 0.08, label: null })}
                    poiStyle={(p) => {
                      const a = activationByPoi.get(p.id)!;
                      const closed = activationPhase(a, now) !== 'open';
                      return {
                        color: QUEUE_META[a.queue_level].color,
                        pulse: !closed && a.queue_level === 'high',
                        dim: closed,
                        size: 34,
                        labelSize: 38,
                        label: p.id === selectedPoiId ? a.brand : null,
                      };
                    }}
                    onPoiClick={(p) => {
                      const a = activationByPoi.get(p.id);
                      if (!a) return;
                      setSelectedId(a.id);
                      document.getElementById(`activation-${a.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    onMapClick={() => setSelectedId(null)}
                  />
                </div>
              </Card>

              <div className="grid gap-5 md:grid-cols-2">
                {sorted.map((a) => (
                  <div key={a.id} id={`activation-${a.id}`}>
                    <ActivationCard
                      activation={a}
                      place={a.poi_id ? (poiMap.get(a.poi_id)?.name ?? null) : null}
                      now={now}
                      selected={a.id === selectedId}
                      saving={setQueue.isPending && setQueue.variables?.id === a.id}
                      onSelect={() => setSelectedId(a.id === selectedId ? null : a.id)}
                      onQueue={(level) => setQueue.mutate({ id: a.id, level })}
                      sellers={sellers}
                      offers={stats.filter((s) => s.offer.activation_id === a.id)}
                      savingSeller={setSeller.isPending && setSeller.variables?.a.id === a.id}
                      onSeller={(sellerId) => setSeller.mutate({ a, sellerId })}
                    />
                  </div>
                ))}
              </div>
            </div>
          )
        }
      </QueryState>
    </div>
  );
}
