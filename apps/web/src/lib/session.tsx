'use client';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { AuthUser } from '@redirect/shared';
import { api, USE_MOCKS } from './api';

// In mock mode the api keeps the signed-in user in memory, so a page reload forgets it.
// We remember the demo email locally and sign in again on load.
const MOCK_EMAIL_KEY = 'redirect.mockEmail';

type SessionState = {
  user: AuthUser | null;
  /** false until the stored session has been restored */
  ready: boolean;
  signIn: (email: string, password: string) => Promise<AuthUser>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionState | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let current = await api.auth.getCurrentUser();
        const saved = USE_MOCKS ? localStorage.getItem(MOCK_EMAIL_KEY) : null;
        if (!current && saved) current = await api.auth.signIn(saved, 'demo');
        if (!cancelled) setUser(current);
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    const unsubscribe = api.auth.onAuthStateChange((u) => setUser(u));
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const u = await api.auth.signIn(email, password);
    if (USE_MOCKS) localStorage.setItem(MOCK_EMAIL_KEY, email.trim().toLowerCase());
    setUser(u);
    return u;
  }, []);

  const signOut = useCallback(async () => {
    await api.auth.signOut();
    if (USE_MOCKS) localStorage.removeItem(MOCK_EMAIL_KEY);
    setUser(null);
    qc.clear();
  }, [qc]);

  return <SessionContext.Provider value={{ user, ready, signIn, signOut }}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside SessionProvider');
  return ctx;
}
