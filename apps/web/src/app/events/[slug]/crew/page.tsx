'use client';
import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowRight, CalendarOff, Clock, LogIn, LogOut, MapPin, Phone } from 'lucide-react';
import type { CurrentShift } from '@redirect/shared';
import { api } from '@/lib/api';
import { crewBase, useMyShift, useMyTasks } from '@/lib/crew';
import { useEvent } from '@/lib/event-context';
import { clock, errorMessage, POI_META } from '@/lib/format';
import { keys } from '@/lib/keys';
import { usePois, useZones } from '@/lib/queries';
import { useNow } from '@/lib/use-now';
import { VenueCanvas } from '@/components/map/VenueCanvas';
import { PRIORITY_META, STATUS_LABEL } from '@/components/tasks/taskMeta';
import { Badge, Dot } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, QueryState } from '@/components/ui/States';

function duration(ms: number) {
  const min = Math.max(0, Math.round(ms / 60_000));
  const h = Math.floor(min / 60);
  return h ? `${h}h ${min % 60}m` : `${min} min`;
}

export default function MyShiftPage() {
  const { event, membership } = useEvent();
  const shiftQ = useMyShift();
  const roleLabel = membership.role === 'lead' ? 'Team lead' : 'Staff';

  return (
    <div>
      <PageHeader eyebrow={roleLabel} title="My shift" subtitle="Where you need to be, until when, and who to call." />
      <QueryState query={shiftQ} loadingLabel="Loading your shift…">
        {(current) =>
          current ? (
            <ShiftView current={current} slug={event.slug} />
          ) : (
            <Card className="p-6">
              <EmptyState title="No shift today" icon={<CalendarOff className="size-8" />}>
                You have no shift now or later today. Your team lead or the organizers can add you to one.
              </EmptyState>
            </Card>
          )
        }
      </QueryState>
    </div>
  );
}

function ShiftView({ current, slug }: { current: CurrentShift; slug: string }) {
  const { event, membership } = useEvent();
  const qc = useQueryClient();
  const now = useNow(15_000);
  const poisQ = usePois();
  const zonesQ = useZones();
  const { shift, assignment, post, team, lead } = current;

  const start = new Date(shift.starts_at).getTime();
  const end = new Date(shift.ends_at).getTime();
  const onNow = now >= start && now < end;
  const checkedIn = !!assignment.checked_in_at && !assignment.checked_out_at;

  const check = useMutation({
    mutationFn: () => (checkedIn ? api.crew.checkOut(shift.id) : api.crew.checkIn(shift.id)),
    onSuccess: (a) => {
      qc.setQueryData<CurrentShift | null>(keys.myShift(event.id), (old) => (old ? { ...old, assignment: a } : old));
      toast.success(a.checked_out_at ? 'Checked out. Thanks for your shift!' : `Checked in at ${clock(a.checked_in_at!)}.`);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
      <div className="space-y-6">
        <Card className="overflow-hidden">
          <div aria-hidden className="h-2" style={{ background: team.color }} />
          <div className="space-y-5 p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Dot color={team.color} />
              <span className="text-sm font-bold text-muted">{team.name}</span>
              {onNow ? <Badge tone="ok">On now</Badge> : now < start ? <Badge tone="info">Up next</Badge> : <Badge>Finished</Badge>}
              {checkedIn && <Badge tone="accent">Checked in</Badge>}
            </div>
            <div>
              <h2 className="font-display text-5xl text-ink">{shift.title}</h2>
              <p className="mt-2 flex items-center gap-2 text-lg text-muted tabular-nums">
                <Clock className="size-5 text-magenta" aria-hidden />
                {clock(shift.starts_at)} – {clock(shift.ends_at)}
                <span className="text-sm text-dim">
                  {onNow ? `· ${duration(end - now)} left` : now < start ? `· starts in ${duration(start - now)}` : ''}
                </span>
              </p>
            </div>
            <div className="flex items-start gap-3 rounded-2xl bg-night/60 p-4 ring-1 ring-line/60">
              <MapPin className="mt-0.5 size-5 shrink-0 text-neon" aria-hidden />
              <div>
                <p className="text-xs font-bold tracking-wider text-dim uppercase">Your post</p>
                <p className="text-lg font-semibold text-ink">{post?.name ?? 'No fixed post'}</p>
                {post && <p className="text-sm text-dim">{POI_META[post.kind].label}</p>}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant={checkedIn ? 'secondary' : 'primary'}
                size="lg"
                loading={check.isPending}
                onClick={() => check.mutate()}
              >
                {checkedIn ? <LogOut className="size-4" /> : <LogIn className="size-4" />}
                {checkedIn ? 'Check out' : 'Check in'}
              </Button>
              <p className="text-sm text-dim">
                {checkedIn
                  ? `Since ${clock(assignment.checked_in_at!)}`
                  : assignment.checked_out_at
                    ? `Checked out at ${clock(assignment.checked_out_at)}`
                    : 'Check in when you reach your post.'}
              </p>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Your lead" />
          <div className="px-6 pb-6">
            {!lead ? (
              <p className="text-sm text-dim">This team has no lead yet. Ask the organizers.</p>
            ) : lead.id === membership.user_id ? (
              <p className="text-sm text-muted">You lead {team.name}. Your crew call you.</p>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <p className="text-lg font-semibold text-ink">{lead.display_name}</p>
                {lead.phone ? (
                  <a
                    href={`tel:${lead.phone}`}
                    className="inline-flex items-center gap-2 rounded-full bg-raised/80 px-4 py-2 text-sm font-semibold text-ink ring-1 ring-line hover:bg-raised"
                  >
                    <Phone className="size-4 text-neon" aria-hidden />
                    {lead.phone}
                  </a>
                ) : (
                  <span className="text-sm text-dim">No phone number</span>
                )}
              </div>
            )}
          </div>
        </Card>

        <OpenTasks slug={slug} />
      </div>

      <Card className="h-fit">
        <CardHeader title="Map" subtitle={post ? 'Your post is the pulsing pin.' : 'The whole venue'} />
        <div className="px-6 pb-6">
          <VenueCanvas
            pois={poisQ.data ?? []}
            zones={zonesQ.data ?? []}
            selectedPoiId={post?.id}
            poiStyle={(p) => (p.id === post?.id ? { pulse: true, size: 26, label: p.name, labelSize: 28 } : { dim: true })}
            zoneStyle={() => ({ opacity: 0.08, label: null })}
            className="rounded-2xl"
          />
        </div>
      </Card>
    </div>
  );
}

function OpenTasks({ slug }: { slug: string }) {
  const tasksQ = useMyTasks();
  const open = (tasksQ.data ?? [])
    .filter((t) => t.status !== 'done')
    .sort((a, b) => PRIORITY_META[a.priority].rank - PRIORITY_META[b.priority].rank);

  return (
    <Card>
      <CardHeader
        title="My open tasks"
        subtitle={tasksQ.isLoading ? 'Loading…' : open.length ? `${open.length} to finish` : 'All done'}
        action={
          <Link href={`${crewBase(slug)}/tasks`} className="inline-flex items-center gap-1 text-sm font-semibold text-neon hover:underline">
            All tasks <ArrowRight className="size-4" />
          </Link>
        }
      />
      <ul className="space-y-2 px-6 pb-6">
        {open.slice(0, 4).map((t) => (
          <li key={t.id} className="flex items-center gap-3 rounded-xl bg-night/60 px-4 py-3 ring-1 ring-line/50">
            <Dot color={PRIORITY_META[t.priority].color} />
            <span className="min-w-0 flex-1 truncate font-semibold text-ink">{t.title}</span>
            {t.due_at && <span className="text-xs text-dim tabular-nums">due {clock(t.due_at)}</span>}
            <Badge tone={t.status === 'in_progress' ? 'warn' : 'neutral'}>{STATUS_LABEL[t.status]}</Badge>
          </li>
        ))}
        {!tasksQ.isLoading && !open.length && <li className="text-sm text-dim">Nothing open. Nice work.</li>}
      </ul>
    </Card>
  );
}
