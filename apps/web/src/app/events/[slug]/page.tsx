'use client';
import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, type Overview } from '@/lib/api';
import { useRealtime } from '@/lib/use-realtime';
import { CoverageCard } from '@/components/live/CoverageCard';
import { ExitsPanel } from '@/components/live/ExitsPanel';
import { PhaseSwitcher } from '@/components/layout/PhaseSwitcher';

export default function LiveOps({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { data: event, error } = useQuery({
    queryKey: ['admin', 'event', slug],
    queryFn: () => api.events.getEvent(slug),
    retry: false,
  });
  useRealtime(event?.id);
  const { data: overview } = useQuery({
    queryKey: ['admin', 'overview', event?.id],
    queryFn: async (): Promise<Overview> => (api.admin ? api.admin.getLiveOverview(event!.id) : {}),
    enabled: !!event,
    refetchInterval: 10_000,
  });

  if (error) {
    return (
      <p className="p-8 text-red-400">
        Could not load event “{slug}”: {(error as Error).message}
      </p>
    );
  }
  if (!event) return <p className="p-8 text-zinc-400">Loading event “{slug}”…</p>;
  const o: Overview = overview ?? {};

  return (
    <main className="space-y-6 p-8">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{event.name}</h1>
        <PhaseSwitcher eventId={event.id} phase={event.phase} />
      </header>
      <div className="grid gap-6 lg:grid-cols-3">
        <CoverageCard covered={o.postsCovered ?? 0} required={o.postsRequired ?? 0} />
        <section className="rounded-xl border border-zinc-800 p-6">
          <h2 className="text-sm text-zinc-400">Open incidents</h2>
          <p className="mt-2 text-7xl font-semibold tabular-nums">{o.openIncidents ?? 0}</p>
        </section>
        {event.phase === 'exit' && (
          <section>
            <h2 className="mb-3 text-sm text-zinc-400">Exit gates</h2>
            <ExitsPanel eventId={event.id} />
          </section>
        )}
      </div>
    </main>
  );
}
