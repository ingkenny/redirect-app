import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { AuthUser, Membership, Unsubscribe } from '../types/domain';
import { allMockAccounts } from '../mocks/crew';
import { delay, listen, mockStore, setMockUser, type MockStore } from '../mocks/store';
import { RedirectApiError, toApiError } from './errors';

export interface AuthApi {
  /** Crew and organizers: email + password. */
  signIn(email: string, password: string): Promise<AuthUser>;
  /** Festival-goers: no account needed. */
  signInAnonymously(): Promise<AuthUser>;
  signOut(): Promise<void>;
  /** The signed-in user restored from storage, or null. Call on app start. */
  getCurrentUser(): Promise<AuthUser | null>;
  /** Fires on sign in, sign out and token refresh. */
  onAuthStateChange(callback: (user: AuthUser | null) => void): Unsubscribe;
  /** Redeems an invite code for the signed-in user; the code sets role and team. */
  joinEvent(code: string): Promise<Membership>;
  /** null means the user is not crew in this event (e.g. a festival-goer). */
  getMyMembership(eventId: string): Promise<Membership | null>;
  /** Saves the Expo push token on the signed-in user's profile (crew and fans). */
  savePushToken(token: string | null): Promise<void>;
}

function toAuthUser(user: User): AuthUser {
  return { id: user.id, email: user.email ?? null, is_anonymous: user.is_anonymous ?? false };
}

const MEMBERSHIP_COLUMNS = 'event_id, user_id, role, team_id';

export function realAuth(client: SupabaseClient): AuthApi {
  async function requireUserId(): Promise<string> {
    const { data } = await client.auth.getSession();
    const id = data.session?.user.id;
    if (!id) throw new RedirectApiError('Please sign in first.', 'not_authenticated');
    return id;
  }

  return {
    async signIn(email, password) {
      const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password });
      if (error || !data.user) {
        throw new RedirectApiError('Wrong email or password.', 'not_authenticated', error);
      }
      return toAuthUser(data.user);
    },

    async signInAnonymously() {
      const { data, error } = await client.auth.signInAnonymously();
      if (error || !data.user) throw toApiError(error, 'Could not start a guest session');
      return toAuthUser(data.user);
    },

    async signOut() {
      const { error } = await client.auth.signOut();
      if (error) throw toApiError(error, 'Could not sign out');
    },

    async getCurrentUser() {
      const { data } = await client.auth.getSession();
      return data.session ? toAuthUser(data.session.user) : null;
    },

    onAuthStateChange(callback) {
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        callback(session ? toAuthUser(session.user) : null);
      });
      return () => data.subscription.unsubscribe();
    },

    async joinEvent(code) {
      await requireUserId();
      const { data, error } = await client.functions.invoke<Membership>('join-event', {
        body: { code: code.trim().toUpperCase() },
      });
      // 400 = bad code; anything else (offline, server error) must not look like a typo.
      const status = (error as { context?: { status?: number } } | null)?.context?.status;
      if (error && status !== 400) {
        if (status === undefined) throw new RedirectApiError('No connection. Check your internet and try again.', 'network', error);
        throw new RedirectApiError('Could not join the event. Please try again.', 'unknown', error);
      }
      if (error || !data) throw new RedirectApiError('This invite code is not valid.', 'invalid_invite_code', error);
      return data;
    },

    async getMyMembership(eventId) {
      const userId = await requireUserId();
      const { data, error } = await client
        .from('event_members')
        .select(MEMBERSHIP_COLUMNS)
        .eq('event_id', eventId)
        .eq('user_id', userId)
        .maybeSingle();
      if (error) throw toApiError(error, 'Could not load your role');
      return (data as Membership | null) ?? null;
    },

    async savePushToken(token) {
      const userId = await requireUserId();
      const { error } = await client.from('profiles').update({ push_token: token }).eq('id', userId);
      if (error) throw toApiError(error, 'Could not save the notification token');
    },
  };
}

export function mockAuth(store: MockStore = mockStore): AuthApi {
  function requireUser(): AuthUser {
    if (!store.currentUser) throw new RedirectApiError('Please sign in first.', 'not_authenticated');
    return store.currentUser;
  }

  return {
    async signIn(email) {
      await delay();
      // Any password works in mock mode; the email must be a demo account.
      const account = allMockAccounts.find((a) => a.email === email.trim().toLowerCase());
      if (!account) throw new RedirectApiError('Wrong email or password.', 'not_authenticated');
      const user: AuthUser = { id: account.profile.id, email: account.email, is_anonymous: false };
      setMockUser(user);
      return user;
    },

    async signInAnonymously() {
      await delay();
      const user: AuthUser = { id: `anon-${Date.now()}`, email: null, is_anonymous: true };
      setMockUser(user);
      return user;
    },

    async signOut() {
      await delay();
      setMockUser(null);
    },

    async getCurrentUser() {
      return store.currentUser;
    },

    onAuthStateChange(callback) {
      return listen(store, 'auth', callback);
    },

    async joinEvent(code) {
      await delay();
      const user = requireUser();
      const invite = store.inviteCodes.find((c) => c.code === code.trim().toUpperCase());
      // Same as join-event: an existing member keeps their role and the code is not used up.
      const existing = invite && store.memberships.find((m) => m.event_id === invite.event_id && m.user_id === user.id);
      if (existing) return existing;
      if (!invite || (invite.max_uses !== null && invite.used_count >= invite.max_uses)) {
        throw new RedirectApiError('This invite code is not valid.', 'invalid_invite_code');
      }
      invite.used_count += 1;
      const membership: Membership = {
        event_id: invite.event_id,
        user_id: user.id,
        role: invite.role,
        team_id: invite.team_id,
      };
      store.memberships = [
        ...store.memberships.filter((m) => !(m.event_id === invite.event_id && m.user_id === user.id)),
        membership,
      ];
      return membership;
    },

    async getMyMembership(eventId) {
      await delay();
      const user = requireUser();
      return store.memberships.find((m) => m.event_id === eventId && m.user_id === user.id) ?? null;
    },

    async savePushToken(token) {
      const user = requireUser();
      store.profiles = store.profiles.map((p) => (p.id === user.id ? { ...p, push_token: token } : p));
    },
  };
}
