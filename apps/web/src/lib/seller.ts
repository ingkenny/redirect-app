'use client';
// Seller side of the dashboard: the coupons (offers) of their stands and the till that redeems codes.
import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Event } from '@redirect/shared';
import { api } from './api';
import { useEvent } from './event-context';
import { keys } from './keys';

/** Stands (activations) this seller runs. */
export function useSellerStands() {
  const { event, membership } = useEvent();
  return useQuery({
    queryKey: keys.sellerStands(event.id),
    queryFn: async () => (await api.activations.listActivations(event.id)).filter((a) => a.seller_id === membership.user_id),
  });
}

/** Offers of my stands, inactive ones included. */
export function useMyOffers() {
  const { event } = useEvent();
  return useQuery({ queryKey: keys.myOffers(event.id), queryFn: () => api.offers.listMyOffers(event.id) });
}

/** Activated / used counts per offer. Fans activate from their phones, so keep it fresh. */
export function useOfferStats() {
  const { event } = useEvent();
  return useQuery({
    queryKey: keys.offerStats(event.id),
    queryFn: () => api.offers.listOfferStats(event.id),
    refetchInterval: 15_000,
  });
}

/** Offer and coupon changes (a fan activates, the seller redeems) refresh the seller views at once. */
export function useSellerRealtime(event: Event | undefined) {
  const qc = useQueryClient();
  const eventId = event?.id;
  useEffect(() => {
    if (!eventId) return;
    return api.offers.subscribeToOffers(eventId, () => {
      qc.invalidateQueries({ queryKey: keys.myOffers(eventId) });
      qc.invalidateQueries({ queryKey: keys.offerStats(eventId) });
    });
  }, [eventId, qc]);
}

/** What the seller types at the till: spaces and dashes removed, upper case. */
export function normalizeCode(raw: string): string {
  return raw.replace(/[\s-]/g, '').toUpperCase();
}
