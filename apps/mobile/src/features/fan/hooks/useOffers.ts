import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';
import { mockOffers, type Offer, type OfferClaim } from '../mocks/offers';
import { useFanEventId } from './useFanEventId';

export type { Offer, OfferClaim };
export type CouponState = 'available' | 'activated' | 'used' | 'expired';

// TEMP: swap these three for api.offers.listOffers / listMyClaims / activateOffer, and add subscribeToOffers in FanRealtime.
const fetchOffers = async (eventId: string) => mockOffers.listOffers(eventId, await api.activations.listActivations(eventId));
const fetchClaims = async (eventId: string) => mockOffers.listMyClaims(eventId);
const claimOffer = async (eventId: string, offerId: string) => mockOffers.activateOffer(eventId, offerId);

export function useOffers() {
  const eventId = useFanEventId();
  return useQuery({ queryKey: ['fan', 'offers', eventId], enabled: !!eventId, queryFn: () => fetchOffers(eventId) });
}

export function useMyClaims() {
  const eventId = useFanEventId();
  return useQuery({ queryKey: ['fan', 'claims', eventId], enabled: !!eventId, queryFn: () => fetchClaims(eventId) });
}

export function useActivateOffer() {
  const eventId = useFanEventId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (offerId: string) => claimOffer(eventId, offerId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fan', 'claims', eventId] }),
  });
}

export function couponState(offer: Offer, claim: OfferClaim | undefined, now: number): CouponState {
  if (claim?.redeemed_at) return 'used';
  if (now > new Date(offer.ends_at).getTime() || !offer.is_active) return 'expired';
  return claim ? 'activated' : 'available';
}

/** Offers (active window or claimed) joined with my claims. */
export function useCoupons(now: number) {
  const offers = useOffers();
  const claims = useMyClaims();
  const data = useMemo(() => {
    if (!offers.data || !claims.data) return undefined;
    const claimOf = (id: string) => claims.data.find((c) => c.offer_id === id);
    const all = offers.data.map((offer) => {
      const claim = claimOf(offer.id);
      return { offer, claim, state: couponState(offer, claim, now) };
    });
    return {
      browse: all,
      mine: all.filter((c) => c.claim),
    };
  }, [offers.data, claims.data, now]);
  return { data, isLoading: offers.isLoading || claims.isLoading, error: (offers.error ?? claims.error) as Error | null, refetch: () => { offers.refetch(); claims.refetch(); } };
}
