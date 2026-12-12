'use client';
import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ShieldAlert } from 'lucide-react';
import { api } from '@/lib/api';
import { EventProvider } from '@/lib/event-context';
import { keys } from '@/lib/keys';
import { useSession } from '@/lib/session';
import { useRealtime } from '@/lib/use-realtime';
import { useCrowdAutopilot } from '@/lib/use-crowd-autopilot';
import { ErrorState, Loading } from '@/components/ui/States';
import { Button } from '@/components/ui/Button';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

/** Loads the event, checks the signed-in user is an organizer, renders sidebar + topbar. */
export function EventShell({ slug, children }: { slug: string; children: ReactNode }) {
  const router = useRouter();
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
  useRealtime(memberQ.data?.role === 'organizer' ? event : undefined);
  // Crowd heatmap + exit queue estimates every 30 s (organizers only; one tab writes).
  useCrowdAutopilot(memberQ.data?.role === 'organizer' && event?.phase !== 'cleanup' && event?.phase !== 'ended' ? event : undefined);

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
  if (!membership || membership.role !== 'organizer') {
    return (
      <div className="grid h-screen place-items-center p-6">
        <div className="max-w-md space-y-4 text-center">
          <ShieldAlert className="mx-auto size-10 text-warn" />
          <h1 className="text-2xl font-bold">Organizers only</h1>
          <p className="text-muted">
            {user.email} is not an organizer of {event.name}. Crew and festival-goers use the Redirect mobile app.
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

  return (
    <EventProvider value={{ event, membership }}>
      <div className="flex min-h-screen">
        <Sidebar slug={slug} phase={event.phase} openIncidents={overviewQ.data?.open_incidents} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar event={event} />
          <main className="mx-auto w-full max-w-[1600px] flex-1 px-6 py-6 lg:px-8">{children}</main>
        </div>
      </div>
    </EventProvider>
  );
}
