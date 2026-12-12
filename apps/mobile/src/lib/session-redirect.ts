import type { AuthUser, Membership } from '@redirect/shared';
import { router, useSegments } from 'expo-router';
import { useEffect } from 'react';

import { routes } from './routes';
import { useSession } from './session';

type RedirectTarget = (typeof routes)[keyof typeof routes];

/**
 * Where the user must be, given who they are and where they are now.
 * Returns null when the current route is allowed.
 */
export function resolveRedirect(
  user: AuthUser | null,
  membership: Membership | null,
  segments: readonly string[],
): RedirectTarget | null {
  const [group, screen] = segments;
  const atWelcome = group === undefined || group === 'index';
  const inAuth = group === '(auth)';

  if (!user) return atWelcome || inAuth ? null : routes.welcome;

  // Sellers work on the web dashboard; on mobile they only get a "use the web" screen.
  if (membership?.role === 'seller') return inAuth && screen === 'seller' ? null : routes.seller;

  // Crew (any other role, including organizers) live in the crew group.
  if (membership) return group === 'crew' || group === 'critical-alert' ? null : routes.crewHome;

  // Anonymous without membership: festival-goer. (auth) stays reachable so a guest can redeem an invite code.
  if (user.is_anonymous) return group === 'fan' || inAuth ? null : routes.fanHome;

  // Email account without membership: needs an invite code.
  return inAuth && screen === 'join' ? null : routes.join;
}

/** Keeps the user on the routes allowed for their session. Call once in the root layout. */
export function useSessionRedirect(): void {
  const { status, user, membership } = useSession();
  const segments = useSegments();

  useEffect(() => {
    if (status !== 'ready') return;
    const target = resolveRedirect(user, membership, segments);
    if (target) router.replace(target);
  }, [status, user, membership, segments]);
}
