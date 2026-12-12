import type { AuthUser, Event as FestivalEvent, Membership } from '@redirect/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { api, EVENT_SLUG } from './api';
import { getErrorMessage } from './errors';
import { sessionKeys } from './query-keys';

export type SessionStatus = 'loading' | 'ready' | 'error';

export interface SessionContextValue {
  user: AuthUser | null;
  /** null for festival-goers and for crew who have not joined yet. */
  membership: Membership | null;
  eventId: string | null;
  /** Signed in anonymously and not crew. */
  isFan: boolean;
  signOut: () => Promise<void>;

  event: FestivalEvent | null;
  status: SessionStatus;
  errorMessage: string | null;
  retry: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signInAnonymously: () => Promise<void>;
  joinEvent: (code: string) => Promise<Membership>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

type AuthState = { ready: boolean; user: AuthUser | null };

function sameUser(a: AuthUser | null, b: AuthUser | null): boolean {
  return a?.id === b?.id && a?.is_anonymous === b?.is_anonymous;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [auth, setAuth] = useState<AuthState>({ ready: false, user: null });

  // Keep the same object on token refreshes so dependent effects don't re-run.
  const applyUser = useCallback((user: AuthUser | null) => {
    setAuth((prev) => (prev.ready && sameUser(prev.user, user) ? prev : { ready: true, user }));
  }, []);

  useEffect(() => {
    let active = true;
    const unsubscribe = api.auth.onAuthStateChange((user) => {
      if (active) applyUser(user);
    });
    api.auth
      .getCurrentUser()
      .then((user) => active && applyUser(user))
      .catch(() => active && applyUser(null));
    return () => {
      active = false;
      unsubscribe();
    };
  }, [applyUser]);

  const user = auth.user;

  const eventQuery = useQuery({
    queryKey: sessionKeys.event(EVENT_SLUG),
    queryFn: () => api.events.getEvent(EVENT_SLUG),
    enabled: user !== null,
  });
  const event = eventQuery.data ?? null;

  const membershipQuery = useQuery({
    queryKey: sessionKeys.membership(event?.id ?? '', user?.id ?? ''),
    queryFn: () => api.auth.getMyMembership(event!.id),
    enabled: user !== null && event !== null,
  });
  const membership = membershipQuery.data ?? null;

  /** Loads event + membership into the cache so the redirect has data as soon as sign-in resolves. */
  const loadSessionData = useCallback(
    async (signedIn: AuthUser) => {
      const loadedEvent = await queryClient.fetchQuery({
        queryKey: sessionKeys.event(EVENT_SLUG),
        queryFn: () => api.events.getEvent(EVENT_SLUG),
      });
      await queryClient.fetchQuery({
        queryKey: sessionKeys.membership(loadedEvent.id, signedIn.id),
        queryFn: () => api.auth.getMyMembership(loadedEvent.id),
      });
    },
    [queryClient],
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      const signedIn = await api.auth.signIn(email, password);
      await loadSessionData(signedIn);
      applyUser(signedIn);
    },
    [applyUser, loadSessionData],
  );

  const signInAnonymously = useCallback(async () => {
    const signedIn = await api.auth.signInAnonymously();
    await loadSessionData(signedIn);
    applyUser(signedIn);
  }, [applyUser, loadSessionData]);

  const joinEvent = useCallback(
    async (code: string) => {
      const joined = await api.auth.joinEvent(code);
      queryClient.setQueryData(sessionKeys.membership(joined.event_id, joined.user_id), joined);
      return joined;
    },
    [queryClient],
  );

  const signOut = useCallback(async () => {
    await api.auth.signOut();
    applyUser(null);
    queryClient.clear();
  }, [applyUser, queryClient]);

  const retry = useCallback(() => {
    void eventQuery.refetch();
    if (event) void membershipQuery.refetch();
  }, [event, eventQuery, membershipQuery]);

  const queryError = eventQuery.error ?? membershipQuery.error;
  const status: SessionStatus = !auth.ready
    ? 'loading'
    : user === null
      ? 'ready'
      : queryError && (!event || membershipQuery.data === undefined)
        ? 'error'
        : !event || membershipQuery.data === undefined
          ? 'loading'
          : 'ready';

  const value = useMemo<SessionContextValue>(
    () => ({
      user,
      membership,
      eventId: event?.id ?? null,
      isFan: user !== null && user.is_anonymous && membership === null,
      signOut,
      event,
      status,
      errorMessage: status === 'error' ? getErrorMessage(queryError) : null,
      retry,
      signIn,
      signInAnonymously,
      joinEvent,
    }),
    [user, membership, event, status, queryError, signOut, retry, signIn, signInAnonymously, joinEvent],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside <SessionProvider>');
  return value;
}
