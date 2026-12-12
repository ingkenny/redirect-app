'use client';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { BellRing, Send } from 'lucide-react';
import { ALERT_PRIORITIES, type Alert, type AlertAudience, type AlertPriority } from '@redirect/shared';
import { api } from '@/lib/api';
import { useCrewAlerts, useTeamStatus } from '@/lib/crew';
import { useEvent } from '@/lib/event-context';
import { clock, errorMessage, PRIORITY_TONE, timeAgo, titleCase } from '@/lib/format';
import { keys } from '@/lib/keys';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { PageHeader } from '@/components/ui/PageHeader';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState, QueryState } from '@/components/ui/States';

const PRIORITY_COLOR: Record<AlertPriority, string> = { info: '#1EC8FF', warning: '#FFC53D', critical: '#FF5A6E' };

export default function CrewAlertsPage() {
  const { membership } = useEvent();
  const isLead = membership.role === 'lead' && !!membership.team_id;
  const alertsQ = useCrewAlerts();
  const teamQ = useTeamStatus(membership.team_id, isLead);

  const audienceLabel = (a: AlertAudience) => {
    if (a.is_public) return 'Everyone, fans too';
    if (a.team_ids?.length) return a.team_ids.includes(membership.team_id ?? '') ? 'Your team' : 'Some teams';
    if (a.zone_ids?.length) return 'People in some zones';
    if (a.roles?.length) return a.roles.map((r) => `${titleCase(r)}s`).join(', ');
    return 'The whole crew';
  };

  return (
    <div>
      <PageHeader
        eyebrow={isLead ? 'Team lead' : 'Staff'}
        title="Alerts"
        subtitle={
          isLead
            ? 'Messages from HQ, live. You can also message your own team; their phones get a push.'
            : 'Messages from HQ and your lead, live. Phones get them as push notifications.'
        }
      />
      <div className={`grid gap-6 ${isLead ? 'xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]' : ''}`}>
        <Card className="h-fit">
          <CardHeader title="For you" subtitle="Newest first" icon={<BellRing className="size-4" />} />
          <div className="px-6 pb-6">
            <QueryState query={alertsQ} loadingLabel="Loading alerts…">
              {(alerts) =>
                alerts.length ? (
                  <ul className="space-y-3">
                    {alerts.map((a) => (
                      <AlertRow key={a.id} alert={a} audience={audienceLabel(a.audience)} />
                    ))}
                  </ul>
                ) : (
                  <EmptyState title="No alerts yet" icon={<BellRing className="size-8" />}>
                    New alerts show up here on their own.
                  </EmptyState>
                )
              }
            </QueryState>
          </div>
        </Card>
        {isLead && <TeamComposer teamId={membership.team_id!} teamName={teamQ.data?.team.name ?? 'your team'} />}
      </div>
    </div>
  );
}

function AlertRow({ alert: a, audience }: { alert: Alert; audience: string }) {
  return (
    <li
      className="rounded-2xl bg-night/60 p-4 ring-1 ring-line/50"
      style={{ borderLeft: `4px solid ${PRIORITY_COLOR[a.priority]}` }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-display text-lg text-neon tabular-nums">{clock(a.created_at)}</span>
        <span className="font-display text-lg text-ink">{a.title}</span>
        <Badge tone={PRIORITY_TONE[a.priority]}>{a.priority}</Badge>
        <span className="ml-auto text-xs text-dim">{timeAgo(a.created_at)}</span>
      </div>
      <p className="mt-1 text-sm text-muted">{a.body}</p>
      <p className="mt-1.5 text-xs text-dim">
        To: <span className="text-muted">{audience}</span>
        {!a.author_id && ' · automated'}
      </p>
    </li>
  );
}

function TeamComposer({ teamId, teamName }: { teamId: string; teamName: string }) {
  const { event } = useEvent();
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [priority, setPriority] = useState<AlertPriority>('info');

  const send = useMutation({
    mutationFn: () => api.alerts.sendAlert(event.id, { title, body, priority, audience: { team_ids: [teamId] } }),
    onSuccess: (alert) => {
      qc.setQueryData<Alert[]>(keys.alerts(event.id), (old) => (old ? [alert, ...old.filter((a) => a.id !== alert.id)] : old));
      toast.success(`Sent to ${teamName}.`);
      setTitle('');
      setBody('');
      setPriority('info');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const ready = title.trim().length > 0 && body.trim().length > 0;

  return (
    <Card className="h-fit">
      <CardHeader title="Message my team" subtitle={`Goes to everyone in ${teamName}.`} />
      <form
        className="space-y-4 px-6 pb-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (ready) send.mutate();
        }}
      >
        <Field label="Title">
          <Input value={title} maxLength={80} placeholder="e.g. Swap at North Entrance" onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Message">
          <Textarea
            rows={3}
            value={body}
            maxLength={500}
            placeholder="e.g. Andrei, take over the scanner at 20:00 so Ioana can eat."
            onChange={(e) => setBody(e.target.value)}
          />
        </Field>
        <Field label="Priority" group>
          <Segmented
            label="Priority"
            value={priority}
            onChange={setPriority}
            options={ALERT_PRIORITIES.map((p) => ({ value: p, label: titleCase(p), color: PRIORITY_COLOR[p] }))}
          />
        </Field>
        <Button type="submit" variant="accent" size="lg" className="w-full" loading={send.isPending} disabled={!ready}>
          <Send className="size-4" /> Send to {teamName}
        </Button>
      </form>
    </Card>
  );
}
