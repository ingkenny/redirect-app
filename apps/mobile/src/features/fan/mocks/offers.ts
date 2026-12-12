import type { Activation } from '@redirect/shared';

// TEMP: local types + in-memory mock, same shape as Robert's planned OffersApi. Swap for api.offers when it lands.
export type Offer = {
  id: string;
  event_id: string;
  activation_id: string;
  title: string;
  description: string;
  value_label: string;
  image_path: string | null;
  starts_at: string;
  ends_at: string;
  max_claims: number | null;
  is_active: boolean;
};

export type OfferClaim = {
  id: string;
  offer_id: string;
  user_id: string;
  code: string;
  activated_at: string;
  redeemed_at: string | null;
};

const HOUR = 3_600_000;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const randomCode = () => Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');

/** Offers on the existing mock activations (matched by brand). */
function buildOffers(eventId: string, acts: Activation[], now: number): Offer[] {
  const by = (brand: string) => acts.find((a) => a.brand === brand)?.id ?? acts[0]?.id ?? '';
  const o = (n: number, brand: string, title: string, description: string, value: string, from: number, to: number): Offer => ({
    id: `mock-offer-${n}`, event_id: eventId, activation_id: by(brand), title, description, value_label: value,
    image_path: null, starts_at: new Date(now + from * HOUR).toISOString(), ends_at: new Date(now + to * HOUR).toISOString(),
    max_claims: null, is_active: true,
  });
  return [
    o(1, 'Fizzwave', '20% off cocktails', 'Any cocktail at the Chill Bar.', '-20%', -4, 8),
    o(2, 'Fizzwave', 'Buy one, get one free', 'Second drink on us.', '1+1', -4, 8),
    o(3, 'Glowza', 'Free LED wristband', 'Light up the night. One per person.', 'FREE', -4, 6),
    o(4, 'Saltline', '2 for 1 surf rides', 'Bring a friend on the wave machine.', '2 for 1', -4, 6),
    o(5, 'Wavecraft', 'Free headphone upgrade', 'Premium sound at the Silent Disco.', 'FREE', 1, 5),
    o(6, 'Glowza', 'Early face-paint deal', 'Was valid this morning only.', '-50%', -10, -2),
  ];
}

const claimsByEvent = new Map<string, OfferClaim[]>();
const offersByEvent = new Map<string, Offer[]>();

export const mockOffers = {
  listOffers(eventId: string, acts: Activation[]): Offer[] {
    if (!offersByEvent.has(eventId)) offersByEvent.set(eventId, buildOffers(eventId, acts, Date.now()));
    return offersByEvent.get(eventId)!;
  },
  listMyClaims(eventId: string): OfferClaim[] {
    return claimsByEvent.get(eventId) ?? [];
  },
  activateOffer(eventId: string, offerId: string): OfferClaim {
    const list = claimsByEvent.get(eventId) ?? [];
    const existing = list.find((c) => c.offer_id === offerId);
    if (existing) return existing;
    const claim: OfferClaim = {
      id: `mock-claim-${offerId}`, offer_id: offerId, user_id: 'me', code: randomCode(),
      activated_at: new Date().toISOString(), redeemed_at: null,
    };
    claimsByEvent.set(eventId, [claim, ...list]);
    return claim;
  },
  /** Demo: the "seller" validates the claim REDEEM_AFTER_MS after the Use screen opens. Returns a cancel fn. */
  scheduleRedeem(eventId: string, claimId: string, onDone: (c: OfferClaim) => void): () => void {
    const t = setTimeout(() => {
      const list = claimsByEvent.get(eventId) ?? [];
      const c = list.find((x) => x.id === claimId);
      if (!c || c.redeemed_at) return;
      const next = { ...c, redeemed_at: new Date().toISOString() };
      claimsByEvent.set(eventId, list.map((x) => (x.id === claimId ? next : x)));
      onDone(next);
    }, 20_000);
    return () => clearTimeout(t);
  },
};
