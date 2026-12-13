'use client';
import { useQuery } from '@tanstack/react-query';
import { BellRing, DoorOpen, Siren, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { useEvent } from '@/lib/event-context';
import { keys } from '@/lib/keys';
import { Card, CardHeader } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/States';
import { PageHeader } from '@/components/ui/PageHeader';
import { AutopilotToggle } from '@/components/live/AutopilotToggle';
import { CoverageCard } from '@/components/live/CoverageCard';
import { ExitsPanel } from '@/components/live/ExitsPanel';
import { StatTile } from '@/components/live/StatTile';
import { CheckinTable } from '@/components/live/CheckinTable';
import { IncidentFeed } from '@/components/live/IncidentFeed';
import { LiveMap } from '@/components/live/LiveMap';

// Live ops: the screen on the projector. Headline numbers, exit gates (all night),
// venue map with coverage and crowd, open incidents, check-ins. All live.
export default function LiveOpsPage() {
  const { event } = useEvent();
  const base = `/events/${event.slug}`;
  const overviewQ = useQuery({
    queryKey: keys.overview(event.id),
    queryFn: () => api.admin.getLiveOverview(event.id),
    refetchInterval: 15_000,
  });
  const o = overviewQ.data;

  if (overviewQ.error) return <ErrorState error={overviewQ.error} onRetry={() => overviewQ.refetch()} />;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Tonight" title="Live ops" subtitle="Coverage, check-ins, incidents and alerts, updating live." actions={<AutopilotToggle />} />
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        <CoverageCard overview={o} href={`${base}/map`} />
        <StatTile
          label="Crew checked in"
          icon={<Users className="size-4" />}
          value={
            <>
              {o?.crew_checked_in ?? 0}
              <span className="text-2xl text-dim"> / {o?.crew_on_shift ?? 0}</span>
            </>
          }
          sub="of the people on shift right now"
          color="#1EC8FF"
          href={`${base}/checkins`}
        />
        <StatTile
          label="Open incidents"
          icon={<Siren className="size-4" />}
          value={o?.open_incidents ?? 0}
          sub={o?.critical_incidents ? `${o.critical_incidents} critical` : 'None critical'}
          color={o?.critical_incidents ? '#FF5A6E' : o?.open_incidents ? '#FFC53D' : '#2EF59A'}
          href={`${base}/incidents`}
        />
        <StatTile
          label="Alerts last hour"
          icon={<BellRing className="size-4" />}
          value={o?.alerts_last_hour ?? 0}
          sub="sent to crew and fans"
          color="#FF2BD6"
          href={`${base}/alerts`}
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <LiveMap />
        <IncidentFeed />
      </div>

      {/* People leave at different times, so the gates are watched all through Live. */}
      <Card>
        <CardHeader title="Exit gates" subtitle="Live queues reported by the staff at each gate" icon={<DoorOpen className="size-4" />} />
        <div className="px-5 pb-5">
          <ExitsPanel />
        </div>
      </Card>

      <CheckinTable />
    </div>
  );
}
