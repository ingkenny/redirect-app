'use client';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CheckCheck, Eye, RotateCcw, Siren, Sparkles } from 'lucide-react';
import { INCIDENT_SEVERITIES, type Incident, type IncidentSeverity, type IncidentUpdate } from '@redirect/shared';
import { api } from '@/lib/api';
import { useCrewIncidents, useTeamStatus } from '@/lib/crew';
import { useEvent } from '@/lib/event-context';
import { errorMessage, INCIDENT_STATUS_TONE, SEVERITY_TONE, timeAgo, titleCase } from '@/lib/format';
import { keys } from '@/lib/keys';
import { ReportIncident } from '@/components/crew/ReportIncident';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState, QueryState } from '@/components/ui/States';

type Filter = 'active' | 'resolved' | 'all';
const SEVERITY_RANK: Record<IncidentSeverity, number> = { critical: 0, high: 1, medium: 2, low: 3 };
const STATUS_LABEL: Record<Incident['status'], string> = { open: 'Open', ack: 'Acknowledged', resolved: 'Resolved' };

export default function CrewIncidentsPage() {
  const { event, membership } = useEvent();
  const qc = useQueryClient();
  const isLead = membership.role === 'lead' && !!membership.team_id;
  const incidentsQ = useCrewIncidents();
  const teamQ = useTeamStatus(membership.team_id, isLead);
  const [filter, setFilter] = useState<Filter>('active');

  const people = new Map((teamQ.data?.members ?? []).map((m) => [m.profile.id, m.profile.display_name]));
  const teamName = teamQ.data?.team.name ?? 'your team';

  const update = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: IncidentUpdate; message: string }) => api.incidents.updateIncident(id, patch),
    onSuccess: (incident, { message }) => {
      qc.setQueryData<Incident[]>(keys.incidents(event.id), (old) => old?.map((i) => (i.id === incident.id ? incident : i)));
      toast.success(message);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <div>
      <PageHeader
        eyebrow={isLead ? 'Team lead' : 'Staff'}
        title="Incidents"
        subtitle={
          isLead
            ? `Reports for ${teamName} and the ones you sent. Acknowledge, set severity and resolve them here.`
            : 'Report what you see. You can follow the reports you sent here.'
        }
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card className="h-fit">
          <CardHeader
            title={isLead ? 'Team reports' : 'My reports'}
            icon={<Siren className="size-4" />}
            action={
              <Segmented
                size="sm"
                label="Filter"
                value={filter}
                onChange={setFilter}
                options={[
                  { value: 'active', label: 'Active' },
                  { value: 'resolved', label: 'Resolved' },
                  { value: 'all', label: 'All' },
                ]}
              />
            }
          />
          <div className="px-6 pb-6">
            <QueryState query={incidentsQ} loadingLabel="Loading incidents…">
              {(incidents) => {
                const shown = incidents
                  .filter((i) => (filter === 'all' ? true : filter === 'resolved' ? i.status === 'resolved' : i.status !== 'resolved'))
                  .sort(
                    (a, b) =>
                      rank(a) - rank(b) || b.created_at.localeCompare(a.created_at),
                  );
                if (!shown.length) {
                  return (
                    <EmptyState title={filter === 'resolved' ? 'Nothing resolved yet' : 'All quiet'} icon={<Siren className="size-8" />}>
                      New reports show up here on their own.
                    </EmptyState>
                  );
                }
                return (
                  <ul className="space-y-3">
                    {shown.map((i) => (
                      <IncidentCard
                        key={i.id}
                        incident={i}
                        reporter={i.reporter_id === membership.user_id ? 'You' : (people.get(i.reporter_id) ?? 'A crew member')}
                        team={
                          i.assigned_team_id === null
                            ? 'HQ (no team yet)'
                            : i.assigned_team_id === membership.team_id
                              ? teamQ.data?.team.name ?? 'Your team'
                              : 'Another team'
                        }
                        canManage={isLead && (i.assigned_team_id === membership.team_id || i.reporter_id === membership.user_id)}
                        busy={update.isPending && update.variables?.id === i.id}
                        onUpdate={(patch, message) => update.mutate({ id: i.id, patch, message })}
                      />
                    ))}
                  </ul>
                );
              }}
            </QueryState>
          </div>
        </Card>
        <ReportIncident />
      </div>
    </div>
  );
}

function rank(i: Incident) {
  const sev = i.severity ?? i.ai_suggestion?.severity;
  return (i.status === 'resolved' ? 10 : 0) + (sev ? SEVERITY_RANK[sev] : 4);
}

function IncidentCard({
  incident: i,
  reporter,
  team,
  canManage,
  busy,
  onUpdate,
}: {
  incident: Incident;
  reporter: string;
  team: string;
  canManage: boolean;
  busy: boolean;
  onUpdate: (patch: IncidentUpdate, message: string) => void;
}) {
  const ai = i.ai_suggestion;
  const severity = i.severity ?? ai?.severity ?? null;

  return (
    <li className={`space-y-3 rounded-2xl bg-night/60 p-4 ring-1 ring-line/50 ${i.status === 'resolved' ? 'opacity-70' : ''}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-ink">{titleCase(i.category)}</span>
        {severity && (
          <Badge tone={SEVERITY_TONE[severity]}>
            {!i.severity && <Sparkles className="size-3" aria-label="AI suggestion" />}
            {severity}
          </Badge>
        )}
        <Badge tone={INCIDENT_STATUS_TONE[i.status]}>{STATUS_LABEL[i.status]}</Badge>
        <span className="ml-auto text-xs text-dim">{timeAgo(i.created_at)}</span>
      </div>
      <div className="flex gap-4">
        <p className="flex-1 text-sm text-muted">{i.description}</p>
        {i.photo_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <a href={i.photo_url} target="_blank" rel="noreferrer" className="shrink-0">
            <img src={i.photo_url} alt="Photo attached to the report" className="size-20 rounded-xl object-cover ring-1 ring-line" />
          </a>
        )}
      </div>
      <p className="text-xs text-dim">
        By {reporter} · {team}
      </p>
      {canManage && i.status !== 'resolved' && ai && !i.severity && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-violet/10 px-3 py-2 text-xs text-muted ring-1 ring-violet/40">
          <Sparkles className="size-3.5 text-magenta" aria-hidden />
          <span className="flex-1">AI: {ai.reasoning}</span>
          <Button
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={() => onUpdate({ severity: ai.severity, category: ai.category }, `Severity set to ${ai.severity}.`)}
          >
            Accept {ai.severity}
          </Button>
        </div>
      )}
      {canManage && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line/40 pt-3">
          {i.status !== 'resolved' && (
            <Segmented
              size="sm"
              label="Severity"
              value={i.severity}
              disabled={busy}
              options={INCIDENT_SEVERITIES.map((s) => ({ value: s, label: titleCase(s) }))}
              onChange={(s) => onUpdate({ severity: s }, `Severity set to ${s}.`)}
            />
          )}
          <div className="ml-auto flex gap-2">
            {i.status === 'open' && (
              <Button size="sm" disabled={busy} onClick={() => onUpdate({ status: 'ack' }, 'Acknowledged. HQ sees you are on it.')}>
                <Eye className="size-3.5" /> Acknowledge
              </Button>
            )}
            {i.status !== 'resolved' ? (
              <Button size="sm" variant="primary" disabled={busy} onClick={() => onUpdate({ status: 'resolved' }, 'Resolved.')}>
                <CheckCheck className="size-3.5" /> Resolve
              </Button>
            ) : (
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => onUpdate({ status: 'open' }, 'Reopened.')}>
                <RotateCcw className="size-3.5" /> Reopen
              </Button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}
