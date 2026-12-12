import type {
  MyOfferClaim,
  Offer,
  OfferChange,
  OfferClaim,
  OfferStand,
  OfferStats,
  OfferWithClaim,
  RedeemedOffer,
  Unsubscribe,
} from '../types/domain';
import { newMockId } from '../mocks/ids';
import { currentMembership, delay, emit, listen, mockStore, nowIso, type MockStore } from '../mocks/store';
import { offerCodeSchema, offerInputSchema, type OfferInput } from '../schemas/offer';
import type { SupabaseClient } from '@supabase/supabase-js';
import { RedirectApiError, toApiError } from './errors';
import { channelName, findOrThrow, parseInput, requireMockUser, requireUserId, requireWritten } from './helpers';

export interface OffersApi {
  // ---------- Fans (any signed-in user, anonymous guests included) ----------
  /** Active offers that have not ended, sorted by start, with their stand and my claim (null if not activated). */
  listOffers(eventId: string): Promise<OfferWithClaim[]>;
  /**
   * Activates an offer and returns the claim with its 6-character code. Activating again returns the same claim.
   * invalid_input: not started yet, over, or no coupons left; not_found: unknown or inactive offer.
   */
  activateOffer(offerId: string): Promise<OfferClaim>;
  /** "My coupons", newest first. Activated = redeemed_at null, used = redeemed_at set. */
  listMyClaims(eventId: string): Promise<MyOfferClaim[]>;

  // ---------- Sellers (own stands) and organizers (every stand) ----------
  /** Offers of my stands, inactive ones included, sorted by start. Organizers get every offer. */
  listMyOffers(eventId: string): Promise<Offer[]>;
  /** Without an id it creates, with one it updates. A seller can only use their own stands. */
  upsertOffer(input: OfferInput): Promise<Offer>;
  /** Also deletes its claims. */
  deleteOffer(offerId: string): Promise<void>;
  /**
   * Marks a coupon as used (code is trimmed and upper-cased).
   * not_found: unknown code; forbidden: another stand's coupon; invalid_input: already used or malformed.
   */
  redeemByCode(eventId: string, code: string): Promise<RedeemedOffer>;
  /** Claimed / redeemed counts per offer (same offers as listMyOffers). */
  listOfferStats(eventId: string): Promise<OfferStats[]>;

  /** Any change to offers or claims you can see (fans: only their own claims); refetch what you show. */
  subscribeToOffers(eventId: string, callback: (change: OfferChange) => void): Unsubscribe;
}

const OFFER_COLUMNS = 'id, event_id, activation_id, title, description, value_label, image_path, starts_at, ends_at, max_claims, is_active';
const CLAIM_COLUMNS = 'id, offer_id, user_id, code, activated_at, redeemed_at';
const STAND_COLUMNS = 'id, brand, title, poi_id';

const byStart = (a: Offer, b: Offer) => a.starts_at.localeCompare(b.starts_at) || a.id.localeCompare(b.id);

/** Postgres errors raised by activate_offer / redeem_offer_code (0016). */
function rpcError(error: { code?: string; message?: string }, fallback: string): RedirectApiError {
  const message = error.message ?? fallback;
  if (error.code === 'P0002') return new RedirectApiError(message, 'not_found', error);
  if (error.code === '22023' || error.code === '23514' || error.code === '23505') return new RedirectApiError(message, 'invalid_input', error);
  if (error.code === '42501') return new RedirectApiError(message, 'forbidden', error);
  return toApiError(error, fallback);
}

export function realOffers(client: SupabaseClient): OffersApi {
  async function role(eventId: string): Promise<string | null> {
    const { data, error } = await client.rpc('my_role', { p_event_id: eventId });
    if (error) throw toApiError(error, 'Could not check your role');
    return (data as string | null) ?? null;
  }
  async function requireSeller(eventId: string): Promise<'seller' | 'organizer'> {
    const r = await role(eventId);
    if (r !== 'seller' && r !== 'organizer') throw new RedirectApiError('Only sellers and organizers can do this.', 'forbidden');
    return r;
  }

  async function myOffers(eventId: string): Promise<Offer[]> {
    const r = await requireSeller(eventId);
    if (r === 'organizer') {
      const { data, error } = await client.from('offers').select(OFFER_COLUMNS).eq('event_id', eventId).order('starts_at').order('id');
      if (error) throw toApiError(error, 'Could not load the offers');
      return (data ?? []) as Offer[];
    }
    const userId = await requireUserId(client);
    const { data, error } = await client
      .from('offers')
      .select(`${OFFER_COLUMNS}, activation:activations!inner(seller_id)`)
      .eq('event_id', eventId)
      .eq('activation.seller_id', userId)
      .order('starts_at')
      .order('id');
    if (error) throw toApiError(error, 'Could not load your offers');
    return (data ?? []).map(({ activation: _a, ...offer }) => offer as Offer);
  }

  return {
    async listOffers(eventId) {
      const { data: session } = await client.auth.getSession();
      const userId = session.session?.user.id;
      const [offers, claims] = await Promise.all([
        client
          .from('offers')
          .select(`${OFFER_COLUMNS}, activation:activations!inner(${STAND_COLUMNS})`)
          .eq('event_id', eventId)
          .eq('is_active', true)
          .gt('ends_at', new Date().toISOString())
          .order('starts_at')
          .order('id'),
        userId
          ? client.from('offer_claims').select(CLAIM_COLUMNS).eq('event_id', eventId).eq('user_id', userId)
          : Promise.resolve({ data: [] as OfferClaim[], error: null }),
      ]);
      if (offers.error) throw toApiError(offers.error, 'Could not load the offers');
      if (claims.error) throw toApiError(claims.error, 'Could not load your coupons');
      const mine = (claims.data ?? []) as OfferClaim[];
      return (offers.data ?? []).map((row) => {
        const { activation, ...offer } = row as unknown as Offer & { activation: OfferStand };
        return { ...offer, activation, my_claim: mine.find((c) => c.offer_id === offer.id) ?? null };
      });
    },

    async activateOffer(offerId) {
      await requireUserId(client);
      const { data, error } = await client.rpc('activate_offer', { p_offer_id: offerId });
      if (error) throw rpcError(error, 'Could not activate the offer');
      return data as OfferClaim;
    },

    async listMyClaims(eventId) {
      const userId = await requireUserId(client);
      const { data, error } = await client
        .from('offer_claims')
        .select(`${CLAIM_COLUMNS}, offer:offers!inner(${OFFER_COLUMNS}, activation:activations!inner(${STAND_COLUMNS}))`)
        .eq('event_id', eventId)
        .eq('user_id', userId)
        .order('activated_at', { ascending: false });
      if (error) throw toApiError(error, 'Could not load your coupons');
      return (data ?? []).map((row) => {
        const { offer, ...claim } = row as unknown as OfferClaim & { offer: Offer & { activation: OfferStand } };
        const { activation, ...plain } = offer;
        return { ...claim, offer: plain, activation };
      });
    },

    listMyOffers: myOffers,

    // RLS (0016): a seller writes only offers of their own stands; event_id always follows the stand (trigger).
    async upsertOffer(input) {
      const { id, ...values } = parseInput(offerInputSchema, input);
      await requireSeller(values.event_id);
      const row = { description: null, image_path: null, max_claims: null, ...values };
      const { data, error } = id
        ? await client.from('offers').update(row).eq('id', id).select(OFFER_COLUMNS)
        : await client.from('offers').insert(row).select(OFFER_COLUMNS);
      if (error?.code === '23503') throw new RedirectApiError('Offer: the stand does not exist.', 'invalid_input', error);
      if (error) throw toApiError(error, 'Could not save the offer');
      return requireWritten(data as Offer[] | null, 'Offer');
    },

    async deleteOffer(offerId) {
      const { data: found, error: findError } = await client.from('offers').select('id').eq('id', offerId).maybeSingle();
      if (findError) throw toApiError(findError, 'Could not load the offer');
      if (!found) throw new RedirectApiError('Offer not found.', 'not_found');
      const { data, error } = await client.from('offers').delete().eq('id', offerId).select('id');
      if (error) throw toApiError(error, 'Could not delete the offer');
      requireWritten(data, 'Offer');
    },

    async redeemByCode(eventId, code) {
      const clean = parseInput(offerCodeSchema, code);
      await requireUserId(client);
      const { data, error } = await client.rpc('redeem_offer_code', { p_event_id: eventId, p_code: clean });
      if (error) throw rpcError(error, 'Could not redeem the coupon');
      const claim = data as OfferClaim;
      const { data: offer, error: offerError } = await client.from('offers').select(OFFER_COLUMNS).eq('id', claim.offer_id).single();
      if (offerError) throw toApiError(offerError, 'Could not load the offer');
      return { claim, offer: offer as Offer };
    },

    async listOfferStats(eventId) {
      const offers = await myOffers(eventId);
      if (!offers.length) return [];
      const { data, error } = await client
        .from('offer_claims')
        .select('offer_id, redeemed_at')
        .in('offer_id', offers.map((o) => o.id));
      if (error) throw toApiError(error, 'Could not load the coupons');
      const claims = (data ?? []) as Pick<OfferClaim, 'offer_id' | 'redeemed_at'>[];
      return offers.map((offer) => {
        const mine = claims.filter((c) => c.offer_id === offer.id);
        return { offer, claimed: mine.length, redeemed: mine.filter((c) => c.redeemed_at).length };
      });
    },

    subscribeToOffers(eventId, callback) {
      const channel = client.channel(channelName(`offers:${eventId}`));
      for (const table of ['offers', 'offer_claims'] as const) {
        channel.on(
          'postgres_changes',
          { event: '*', schema: 'public', table, filter: `event_id=eq.${eventId}` },
          (payload) => {
            const id = ((payload.new as { id?: string })?.id ?? (payload.old as { id?: string })?.id) as string | undefined;
            if (id) callback({ table, id });
          },
        );
      }
      channel.subscribe();
      return () => {
        void client.removeChannel(channel);
      };
    },
  };
}

export function mockOffers(store: MockStore = mockStore): OffersApi {
  const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const stand = (activationId: string): OfferStand => {
    const a = findOrThrow(store.activations, (x) => x.id === activationId, 'Stand');
    return { id: a.id, brand: a.brand, title: a.title, poi_id: a.poi_id };
  };
  const isSellerOf = (activationId: string) => {
    const m = currentMembership(store);
    const a = store.activations.find((x) => x.id === activationId);
    return !!m && m.role === 'seller' && !!a && a.event_id === m.event_id && a.seller_id === m.user_id;
  };
  const requireSeller = () => {
    requireMockUser(store);
    const m = currentMembership(store);
    if (!m || (m.role !== 'seller' && m.role !== 'organizer')) {
      throw new RedirectApiError('Only sellers and organizers can do this.', 'forbidden');
    }
    return m;
  };
  const canManage = (activationId: string) => currentMembership(store)?.role === 'organizer' || isSellerOf(activationId);
  const myOffers = (eventId: string) => {
    requireSeller();
    return store.offers.filter((o) => o.event_id === eventId && canManage(o.activation_id)).sort(byStart);
  };
  const change = (table: OfferChange['table'], id: string) => emit(store, 'offers', { table, id });

  return {
    async listOffers(eventId) {
      await delay();
      const userId = store.currentUser?.id;
      const now = new Date().toISOString();
      return store.offers
        .filter((o) => o.event_id === eventId && o.is_active && o.ends_at > now)
        .sort(byStart)
        .map((o) => ({
          ...o,
          activation: stand(o.activation_id),
          my_claim: store.offerClaims.find((c) => c.offer_id === o.id && c.user_id === userId) ?? null,
        }));
    },

    async activateOffer(offerId) {
      await delay();
      const user = requireMockUser(store);
      const offer = findOrThrow(store.offers, (o) => o.id === offerId && o.is_active, 'Offer');
      const existing = store.offerClaims.find((c) => c.offer_id === offerId && c.user_id === user.id);
      if (existing) return existing;
      const now = nowIso();
      if (now < offer.starts_at) throw new RedirectApiError('This offer has not started yet.', 'invalid_input');
      if (now >= offer.ends_at) throw new RedirectApiError('This offer is over.', 'invalid_input');
      if (offer.max_claims !== null && store.offerClaims.filter((c) => c.offer_id === offerId).length >= offer.max_claims) {
        throw new RedirectApiError('No coupons left for this offer.', 'invalid_input');
      }
      const used = new Set(store.offerClaims.map((c) => c.code));
      let code = '';
      do code = Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
      while (used.has(code));
      const claim: OfferClaim = { id: newMockId(), offer_id: offerId, user_id: user.id, code, activated_at: now, redeemed_at: null };
      store.offerClaims = [...store.offerClaims, claim];
      change('offer_claims', claim.id);
      return claim;
    },

    async listMyClaims(eventId) {
      await delay();
      const user = requireMockUser(store);
      return store.offerClaims
        .filter((c) => c.user_id === user.id)
        .flatMap((c) => {
          const offer = store.offers.find((o) => o.id === c.offer_id && o.event_id === eventId);
          return offer ? [{ ...c, offer, activation: stand(offer.activation_id) }] : [];
        })
        .sort((a, b) => b.activated_at.localeCompare(a.activated_at));
    },

    async listMyOffers(eventId) {
      await delay();
      return myOffers(eventId);
    },

    async upsertOffer(input) {
      await delay();
      const data = parseInput(offerInputSchema, input);
      requireSeller();
      const activation = findOrThrow(store.activations, (a) => a.id === data.activation_id, 'Stand');
      if (!canManage(activation.id)) throw new RedirectApiError("You don't have access to this.", 'forbidden');
      const existing = data.id ? store.offers.find((o) => o.id === data.id) : undefined;
      if (data.id && (!existing || !canManage(existing.activation_id))) {
        throw new RedirectApiError("Offer not found, or you don't have access to it.", 'forbidden');
      }
      const offer: Offer = {
        id: existing?.id ?? newMockId(),
        event_id: activation.event_id,
        activation_id: activation.id,
        title: data.title,
        description: data.description ?? null,
        value_label: data.value_label,
        image_path: data.image_path ?? null,
        starts_at: data.starts_at,
        ends_at: data.ends_at,
        max_claims: data.max_claims ?? null,
        is_active: data.is_active,
      };
      store.offers = existing ? store.offers.map((o) => (o.id === offer.id ? offer : o)) : [...store.offers, offer];
      change('offers', offer.id);
      return offer;
    },

    async deleteOffer(offerId) {
      await delay();
      requireMockUser(store);
      const offer = findOrThrow(store.offers, (o) => o.id === offerId, 'Offer');
      if (!canManage(offer.activation_id)) throw new RedirectApiError("Offer not found, or you don't have access to it.", 'forbidden');
      store.offers = store.offers.filter((o) => o.id !== offerId);
      store.offerClaims = store.offerClaims.filter((c) => c.offer_id !== offerId);
      change('offers', offerId);
    },

    async redeemByCode(eventId, code) {
      await delay();
      const clean = parseInput(offerCodeSchema, code);
      requireMockUser(store);
      const claim = store.offerClaims.find(
        (c) => c.code === clean && store.offers.some((o) => o.id === c.offer_id && o.event_id === eventId),
      );
      if (!claim) throw new RedirectApiError('Unknown code.', 'not_found');
      const offer = findOrThrow(store.offers, (o) => o.id === claim.offer_id, 'Offer');
      if (!canManage(offer.activation_id)) throw new RedirectApiError('This coupon belongs to another stand.', 'forbidden');
      if (claim.redeemed_at) throw new RedirectApiError('This coupon was already used.', 'invalid_input');
      const redeemed: OfferClaim = { ...claim, redeemed_at: nowIso() };
      store.offerClaims = store.offerClaims.map((c) => (c.id === claim.id ? redeemed : c));
      change('offer_claims', claim.id);
      return { claim: redeemed, offer };
    },

    async listOfferStats(eventId) {
      await delay();
      return myOffers(eventId).map((offer) => {
        const claims = store.offerClaims.filter((c) => c.offer_id === offer.id);
        return { offer, claimed: claims.length, redeemed: claims.filter((c) => c.redeemed_at).length };
      });
    },

    subscribeToOffers(eventId, callback) {
      return listen(store, 'offers', (c) => {
        if (c.table === 'offers') {
          const offer = store.offers.find((o) => o.id === c.id);
          // deleted offers are gone from the store; pass them on so lists refresh
          if (!offer || offer.event_id === eventId) callback(c);
          return;
        }
        const claim = store.offerClaims.find((x) => x.id === c.id);
        const offer = claim && store.offers.find((o) => o.id === claim.offer_id);
        if (!offer || offer.event_id !== eventId) return;
        // fans only hear about their own claims (like RLS on the real backend)
        if (claim.user_id === store.currentUser?.id || canManage(offer.activation_id)) callback(c);
      });
    },
  };
}
