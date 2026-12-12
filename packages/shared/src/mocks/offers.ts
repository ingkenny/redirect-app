import type { Offer, OfferClaim } from '../types/domain';
import { EVENT_ID, USER_IDS, activationId, offerClaimId, offerId } from './ids';

const MIN = 60 * 1000;
const HOUR = 60 * MIN;

/** Coupons of the (fictional) brand stands. The seller demo account runs the Fizzwave ones (activations 3 and 6). */
export function buildMockOffers(now: number): Offer[] {
  const o = (
    n: number, activation: number, title: string, description: string, value_label: string,
    from: number, to: number, max_claims: number | null = null, is_active = true,
  ): Offer => ({
    id: offerId(n),
    event_id: EVENT_ID,
    activation_id: activationId(activation),
    title,
    description,
    value_label,
    image_path: `https://picsum.photos/seed/echo-offer-${n}/800/500`,
    starts_at: new Date(now + from).toISOString(),
    ends_at: new Date(now + to).toISOString(),
    max_claims,
    is_active,
  });
  return [
    o(1, 3, 'Two cold drinks for one', 'Any two drinks from the Chill Bar menu, pay for one.', '2 for 1', -2 * HOUR, 6 * HOUR),
    o(2, 3, 'Free reusable bottle', 'Show the code, get a Fizzwave bottle. While stocks last.', 'FREE', -1 * HOUR, 8 * HOUR, 50),
    o(3, 1, 'Glow kit discount', 'UV paint and two glow sticks at the Neon Lab.', '-30%', -3 * HOUR, 6 * HOUR),
    o(4, 2, 'Skip the surf queue', 'One ride on the wave machine without waiting.', 'VIP', -1 * HOUR, 5 * HOUR, 20),
    o(5, 4, 'Premium headphones', 'The wireless pair with all three channels, no deposit.', 'FREE', 1 * HOUR, 5 * HOUR),
    o(6, 6, 'Sunset Tasting early access', 'Taste the new flavours 30 minutes before everyone else.', 'EARLY', 20 * HOUR, 22 * HOUR, 30, false),
  ];
}

export function buildMockOfferClaims(now: number): OfferClaim[] {
  const c = (n: number, offer: number, user_id: string, code: string, activatedAgo: number, redeemedAgo: number | null): OfferClaim => ({
    id: offerClaimId(n),
    offer_id: offerId(offer),
    user_id,
    code,
    activated_at: new Date(now - activatedAgo).toISOString(),
    redeemed_at: redeemedAgo === null ? null : new Date(now - redeemedAgo).toISOString(),
  });
  return [
    c(1, 1, USER_IDS.bianca, 'FZ2B4K', 50 * MIN, 30 * MIN),
    c(2, 1, USER_IDS.paul, 'FZ7QMP', 20 * MIN, null),
    c(3, 4, USER_IDS.radu, 'SL9XWR', 40 * MIN, 35 * MIN),
  ];
}
