'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { History } from 'lucide-react';
import { ALERT_PRIORITIES, type AlertPriority } from '@redirect/shared';
import { api } from '@/lib/api';
import { audienceSummary } from '@/lib/alerts';
import { useEvent } from '@/lib/event-context';
import { clock, PRIORITY_TONE, timeAgo } from '@/lib/format';
import { keys } from '@/lib/keys';
import { byId, useTeams, useZones } from '@/lib/queries';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState, QueryState } from '@/components/ui/States';

type Filter = 'all' | AlertPriority;

/** Every alert of the event, newest first (organizers see them all), live. */
export function AlertHistory() {
  const { event } = useEvent();
  const alertsQ = useQuery({ queryKey: keys.alerts(event.id), queryFn: () => api.alerts.listAlerts(event.id) });
  const teams = byId(useTeams().data);
  const zones = byId(useZones().data);
  const [filter, setFilter] = useState<Filter>('all');

  return (
    <Card>
      <CardHeader
        title="Sent"
        subtitle="History, live"
        icon={<History className="size-4" />}
        action={
          <Segmented<Filter>
            size="sm"
            label="Filter by priority"
            value={filter}
            onChange={setFilter}
            options={[{ value: 'all', label: 'All' }, ...ALERT_PRIORITIES.map((p) => ({ value: p, label: p[0].toUpperCase() + p.slice(1) }))]}
          />
        }
      />
      <div className="px-3 pb-3">
        <QueryState query={alertsQ} loadingLabel="Loading alerts…">
          {(alerts) => {
            const list = filter === 'all' ? alerts : alerts.filter((a) => a.priority === filter);
            if (!list.length) return <EmptyState title="No alerts yet">Alerts you send show up here.</EmptyState>;
            return (
              <ul className="space-y-2">
                {list.map((a) => (
                  <li
                    key={a.id}
                    className={`rounded-2xl border-[1.5px] bg-night/50 p-3 ${a.priority === 'critical' ? 'border-bad/60' : 'border-line/50'}`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-lg text-neon">{clock(a.created_at)}</span>
                      <span className="text-magenta">•</span>
                      <span className="font-display text-lg text-ink">{a.title}</span>
                      <Badge tone={PRIORITY_TONE[a.priority]}>{a.priority}</Badge>
                      <span className="ml-auto text-xs text-dim">{timeAgo(a.created_at)}</span>
                    </div>
                    <p className="mt-1 text-sm text-muted">{a.body}</p>
                    <p className="mt-1.5 text-xs text-dim">
                      To: <span className="text-muted">{audienceSummary(a.audience, teams, zones)}</span>
                      {!a.author_id && ' · automated'}
                    </p>
                  </li>
                ))}
              </ul>
            );
          }}
        </QueryState>
      </div>
    </Card>
  );
}
