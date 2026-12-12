'use client';
import Link from 'next/link';
import { ArrowRight, Siren, Sparkles } from 'lucide-react';
import { useEvent } from '@/lib/event-context';
import { INCIDENT_STATUS_TONE, SEVERITY_TONE, timeAgo, titleCase } from '@/lib/format';
import { byId, useIncidents, useTeams } from '@/lib/queries';
import { Badge, Dot } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState, QueryState } from '@/components/ui/States';

const MAX = 8;

/** Open incidents, newest first, live. Details and AI triage live on the Incidents page. */
export function IncidentFeed() {
  const { event } = useEvent();
  const incidentsQ = useIncidents();
  const teams = byId(useTeams().data);
  const href = `/events/${event.slug}/incidents`;

  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Incidents"
        subtitle="Open and acknowledged, newest first"
        icon={<Siren className="size-4" />}
        action={
          <Link href={href} className="inline-flex items-center gap-1 text-xs font-bold tracking-wider text-neon uppercase hover:underline">
            All <ArrowRight className="size-3.5" />
          </Link>
        }
      />
      <div className="flex-1 px-3 pb-3">
        <QueryState query={incidentsQ} loadingLabel="Loading incidents…">
          {(all) => {
            const open = all.filter((i) => i.status !== 'resolved').slice(0, MAX);
            if (!open.length) return <EmptyState title="All clear">No open incidents right now.</EmptyState>;
            return (
              <ul className="space-y-2">
                {open.map((i) => {
                  const severity = i.severity ?? i.ai_suggestion?.severity ?? null;
                  const aiOnly = !i.severity && !!i.ai_suggestion;
                  const team = teams.get(i.assigned_team_id ?? i.ai_suggestion?.team_id ?? '');
                  const critical = severity === 'critical';
                  return (
                    <li key={i.id}>
                      <Link
                        href={`${href}?id=${i.id}`}
                        className={`block rounded-2xl border-[1.5px] bg-night/50 p-3 transition-colors hover:bg-raised/50 ${
                          critical ? 'border-bad/70 shadow-[0_0_18px_-6px] shadow-bad' : 'border-line/50'
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-display mr-1 text-lg text-ink">{titleCase(i.category)}</span>
                          {severity && (
                            <Badge tone={SEVERITY_TONE[severity]}>
                              {aiOnly && <Sparkles className="size-3" aria-label="AI suggestion" />}
                              {severity}
                            </Badge>
                          )}
                          <Badge tone={INCIDENT_STATUS_TONE[i.status]}>{i.status === 'ack' ? 'Acknowledged' : i.status}</Badge>
                          <span className="ml-auto text-xs text-dim">{timeAgo(i.created_at)}</span>
                        </div>
                        <p className="mt-1.5 line-clamp-2 text-sm text-muted">{i.description}</p>
                        {team && (
                          <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-dim">
                            <Dot color={team.color} /> {i.assigned_team_id ? team.name : `AI suggests ${team.name}`}
                          </p>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            );
          }}
        </QueryState>
      </div>
    </Card>
  );
}
