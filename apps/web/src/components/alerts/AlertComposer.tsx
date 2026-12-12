'use client';
import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Send } from 'lucide-react';
import { ALERT_PRIORITIES, alertInputSchema, type AlertAudience, type AlertPriority, type Team } from '@redirect/shared';
import { api } from '@/lib/api';
import { audienceSummary, cleanAudience, crewReach } from '@/lib/alerts';
import { useEvent } from '@/lib/event-context';
import { errorMessage } from '@/lib/format';
import { keys } from '@/lib/keys';
import { byId, useMembers, useTeams, useZones } from '@/lib/queries';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { AlertPreview } from './AlertPreview';
import { AudiencePicker } from './AudiencePicker';

export type AlertDraft = { title: string; body: string; priority: AlertPriority; audience: AlertAudience };

export const EMPTY_DRAFT: AlertDraft = { title: '', body: '', priority: 'info', audience: {} };

const PRIORITY_COLOR: Record<AlertPriority, string> = { info: '#4FC3FF', warning: '#FFC53D', critical: '#FF5A6E' };

/** Ready-made alerts for the most common situations (and the live demo). */
function templates(teams: Team[]): { label: string; draft: AlertDraft }[] {
  const entrance = teams.find((t) => /entrance/i.test(t.name));
  return [
    {
      label: 'Crowd surge at the entrance',
      draft: {
        title: 'Crowd surge at North Entrance',
        body: 'Open lanes 3 and 4 now and hold the queue behind the barriers. Lead, confirm on radio channel 2.',
        priority: 'critical',
        audience: entrance ? { team_ids: [entrance.id] } : {},
      },
    },
    {
      label: 'Weather warning',
      draft: {
        title: 'Strong wind expected at 23:00',
        body: 'Secure loose banners and flags. Stage crew: check the truss ties before the next set.',
        priority: 'warning',
        audience: {},
      },
    },
    {
      label: 'Public: set delayed',
      draft: {
        title: 'Main Stage running 15 min late',
        body: 'The next set starts 15 minutes later than planned. Grab a drink, we will be right back!',
        priority: 'info',
        audience: { is_public: true },
      },
    },
  ];
}

export function AlertComposer({ initial }: { initial: AlertDraft }) {
  const { event } = useEvent();
  const qc = useQueryClient();
  const teamsQ = useTeams();
  const zones = byId(useZones().data);
  const members = useMembers().data ?? [];
  const [draft, setDraft] = useState<AlertDraft>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const teams = byId(teamsQ.data);
  const audience = cleanAudience(draft.audience);
  const summary = audienceSummary(audience, teams, zones);
  const reach = crewReach(audience, members);

  const send = useMutation({
    mutationFn: () => api.alerts.sendAlert(event.id, { ...draft, audience }),
    onSuccess: (a) => {
      toast.success(`“${a.title}” sent to ${summary}.`);
      qc.invalidateQueries({ queryKey: keys.alerts(event.id) });
      qc.invalidateQueries({ queryKey: keys.overview(event.id) });
      setDraft(EMPTY_DRAFT);
    },
    onError: (e) => toast.error(`Could not send: ${errorMessage(e)}`),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = alertInputSchema.safeParse({ ...draft, audience });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[String(issue.path[0])] ??= issue.message;
      setErrors(next);
      return;
    }
    setErrors({});
    send.mutate();
  }

  const set = (patch: Partial<AlertDraft>) => setDraft((d) => ({ ...d, ...patch }));

  return (
    <Card>
      <CardHeader title="New alert" subtitle="Lands on phones in real time; critical alerts take over the whole screen" />
      <form onSubmit={submit} className="grid gap-8 px-6 pb-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <span className="self-center text-xs font-bold tracking-wider text-dim uppercase">Templates</span>
            {templates(teamsQ.data ?? []).map((t) => (
              <button
                key={t.label}
                type="button"
                onClick={() => setDraft(t.draft)}
                className="rounded-full bg-raised/70 px-3 py-1 text-xs font-semibold text-muted ring-1 ring-line hover:text-ink"
              >
                {t.label}
              </button>
            ))}
          </div>

          <Field label="Priority" group>
            <div>
              <Segmented
                label="Priority"
                value={draft.priority}
                onChange={(priority) => set({ priority })}
                options={ALERT_PRIORITIES.map((p) => ({ value: p, label: p[0].toUpperCase() + p.slice(1), color: PRIORITY_COLOR[p] }))}
              />
            </div>
          </Field>
          <Field label="Title" error={errors.title} hint={`${draft.title.length}/80`}>
            <Input value={draft.title} maxLength={80} placeholder="Crowd surge at North Entrance" onChange={(e) => set({ title: e.target.value })} />
          </Field>
          <Field label="Message" error={errors.body} hint={`${draft.body.length}/500`}>
            <Textarea rows={3} value={draft.body} maxLength={500} placeholder="What should people do?" onChange={(e) => set({ body: e.target.value })} />
          </Field>
          <Field label="Audience" group>
            <AudiencePicker value={draft.audience} onChange={(a) => set({ audience: a })} />
          </Field>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/50 pt-5">
            <p className="text-sm text-muted">
              {audience.is_public ? (
                <>Every fan with the app + <b className="text-ink">{reach}</b> crew</>
              ) : (
                <>
                  Reaches <b className="text-ink">{reach}</b> crew member{reach === 1 ? '' : 's'}
                  {audience.zone_ids?.length ? ' (fewer: only those posted in the zones)' : ''}
                </>
              )}
            </p>
            <Button type="submit" size="lg" variant={draft.priority === 'critical' ? 'accent' : 'primary'} loading={send.isPending}>
              <Send className="size-4" /> {draft.priority === 'critical' ? 'Send critical alert' : 'Send alert'}
            </Button>
          </div>
        </div>

        <div className="lg:sticky lg:top-28 lg:self-start">
          <AlertPreview title={draft.title} body={draft.body} priority={draft.priority} audience={summary} />
        </div>
      </form>
    </Card>
  );
}
