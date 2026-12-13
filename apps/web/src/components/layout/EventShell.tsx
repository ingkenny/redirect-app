'use client';
import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ShieldAlert } from 'lucide-react';
import { api } from '@/lib/api';
import { EventProvider } from '@/lib/event-context';
import { keys } from '@/lib/keys';
import { useSession } from '@/lib/session';
import { useRealtime } from '@/lib/use-realtime';
import { useCrowdAutopilot } from '@/lib/use-crowd-autopilot';
import { crewBase, isCrewRole, roleHome, sellerBase, useCrewRealtime, WEB_ROLES } from '@/lib/crew';
import { useSellerRealtime } from '@/lib/seller';
import { ErrorState, Loading } from '@/components/ui/States';
import { Button } from '@/components/ui/Button';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

/**
 * Loads the event and the signed-in member, renders sidebar + topbar.
 * Organizers get the full dashboard; leads and staff get their own pages under /crew.
 */
export function EventShell({ slug, children }: { slug: string; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, ready, signOut } = useSession();

  useEffect(() => {
    if (ready && !user) router.replace(`/login?next=${encodeURIComponent(`/events/${slug}`)}`);
  }, [ready, user, router, slug]);

  const eventQ = useQuery({ queryKey: keys.event(slug), queryFn: () => api.events.getEvent(slug), enabled: !!user });
  const event = eventQ.data;
  const memberQ = useQuery({
    queryKey: keys.membership(event?.id ?? ''),
    queryFn: () => api.auth.getMyMembership(event!.id),
    enabled: !!event && !!user,
  });
  const role = memberQ.data?.role;
  const crew = isCrewRole(role);
  useRealtime(role === 'organizer' ? event : undefined);
  useCrewRealtime(crew ? event : undefined);
  useSellerRealtime(role === 'seller' || role === 'organizer' ? event : undefined);
  // Crowd heatmap + exit queue estimates every 10 s while the festival is live (organizers only; one tab writes).
  useCrowdAutopilot(memberQ.data?.role === 'organizer' && (event?.phase === 'live' || event?.phase === 'exit') ? event : undefined);

  // Each role stays on its own pages: organizer pages call admin-only APIs.
  const onCrewPage = pathname.startsWith(crewBase(slug));
  const onSellerPage = pathname.startsWith(sellerBase(slug));
  const wrongPage =
    (crew && !onCrewPage) || (role === 'seller' && !onSellerPage) || (role === 'organizer' && (onCrewPage || onSellerPage));
  useEffect(() => {
    if (wrongPage && role) router.replace(roleHome(role, slug));
  }, [wrongPage, role, router, slug]);

  const overviewQ = useQuery({
    queryKey: keys.overview(event?.id ?? ''),
    queryFn: () => api.admin.getLiveOverview(event!.id),
    enabled: memberQ.data?.role === 'organizer',
    refetchInterval: 15_000,
  });

  if (!ready || !user) return <Loading label="Checking your session…" className="h-screen" />;
  if (eventQ.error) return <ErrorState error={eventQ.error} onRetry={() => eventQ.refetch()} />;
  if (!event || memberQ.isLoading) return <Loading label="Loading event…" className="h-screen" />;
  if (memberQ.error) return <ErrorState error={memberQ.error} onRetry={() => memberQ.refetch()} />;

  const membership = memberQ.data;
  if (!membership || !WEB_ROLES.includes(membership.role)) {
    return (
      <div className="grid h-screen place-items-center p-6">
        <div className="max-w-md space-y-4 text-center">
          <ShieldAlert className="mx-auto size-10 text-warn" />
          <h1 className="text-2xl font-bold">Use the mobile app</h1>
          <p className="text-muted">
            {user.email} {membership ? `is a ${membership.role} at` : 'is not part of the crew of'} {event.name}. The web dashboard is for organizers, team leads, staff and sellers; volunteers and festival-goers use the Redirect mobile app.
          </p>
          <Button
            variant="primary"
            onClick={async () => {
              await signOut();
              router.replace('/login');
            }}
          >
            Sign in with another account
          </Button>
          <p className="text-xs text-dim">
            <Link href="/login" className="underline">
              Back to login
            </Link>
          </p>
        </div>
      </div>
    );
  }

  if (wrongPage) return <Loading label="Opening your pages…" className="h-screen" />;

  return (
    <EventProvider value={{ event, membership }}>
      <div className="flex min-h-screen">
        <Sidebar slug={slug} phase={event.phase} role={membership.role} openIncidents={overviewQ.data?.open_incidents} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar event={event} role={membership.role} />
          <main className="page-enter mx-auto w-full max-w-[1480px] flex-1 px-6 py-8 lg:px-10 lg:py-10">{children}</main>
        </div>
      </div>
    </EventProvider>
  );
}
