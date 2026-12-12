import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';
import type { MyOfferClaim, OfferWithClaim } from '@redirect/shared';
import { useActivations } from './useActivations';
import { useFanEventId } from './useFanEventId';

export const PARTNER_STAND = 'Partner stand';

export type Offer = OfferWithClaim;
export type OfferClaim = MyOfferClaim;
export type CouponState = 'available' | 'activated' | 'used' | 'expired';

export function useOffers() {
  const eventId = useFanEventId();
  return useQuery({ queryKey: ['fan', 'offers', 'v2', eventId], enabled: !!eventId, queryFn: () => api.offers.listOffers(eventId) });
}

export function useMyClaims() {
  const eventId = useFanEventId();
  return useQuery({ queryKey: ['fan', 'claims', 'v2', eventId], enabled: !!eventId, queryFn: () => api.offers.listMyClaims(eventId) });
}

export function useActivateOffer() {
  const eventId = useFanEventId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (offerId: string) => api.offers.activateOffer(offerId),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['fan', 'offers'] }), qc.invalidateQueries({ queryKey: ['fan', 'claims'] })]),
  });
}

export function couponState(offer: Offer, claim: { redeemed_at: string | null } | null | undefined, now: number): CouponState {
  if (claim?.redeemed_at) return 'used';
  if (now > new Date(offer.ends_at).getTime() || !offer.is_active) return 'expired';
  return claim ? 'activated' : 'available';
}

/** Offers (active window or claimed) joined with my claims. */
export function useCoupons(now: number) {
  const offers = useOffers();
  const claims = useMyClaims();
  const acts = useActivations(0).data;
  const data = useMemo(() => {
    if (!offers.data || !claims.data) return undefined;
    const all = offers.data.map((offer) => {
      const claim = offer.my_claim ?? claims.data.find((c) => c.offer_id === offer.id) ?? undefined;
      const stand = offer.activation ?? acts?.find((a) => a.id === offer.activation_id);
      return { offer, claim, state: couponState(offer, claim, now), brand: stand?.brand ?? PARTNER_STAND, poiId: stand?.poi_id ?? null };
    });
    return {
      browse: all,
      mine: all.filter((c) => c.claim),
    };
  }, [offers.data, claims.data, acts, now]);
  return { data, isLoading: offers.isLoading || claims.isLoading, error: (offers.error ?? claims.error) as Error | null, refetch: () => { offers.refetch(); claims.refetch(); } };
}
