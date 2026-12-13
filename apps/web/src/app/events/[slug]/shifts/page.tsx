'use client';
import { useMemo, useState } from 'react';
import { CalendarClock, Plus } from 'lucide-react';
import { dayKey } from '@redirect/shared';
import { api } from '@/lib/api';
import { useCrud } from '@/lib/crud';
import { useEvent } from '@/lib/event-context';
import { dayLabel } from '@/lib/format';
import { keys } from '@/lib/keys';
import { useNow } from '@/lib/use-now';
import { byId, useAssignments, useMembers, usePois, useShifts, useTeams } from '@/lib/queries';
import { BigStat } from '@/components/ui/BigStat';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Dot } from '@/components/ui/Badge';
import { PageHeader } from '@/components/ui/PageHeader';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState, QueryState } from '@/components/ui/States';
import { AssignmentDialog, type ShiftDraft } from '@/components/shifts/AssignmentDialog';
import { ShiftTimeline } from '@/components/shifts/ShiftTimeline';

const HOUR = 3_600_000;

export default function ShiftsPage() {
  const { event } = useEvent();
  const now = useNow();
  const shiftsQ = useShifts();
  const teamsQ = useTeams();
  const assignments = useAssignments().data ?? [];
  const members = useMembers().data ?? [];
  const posts = (usePois().data ?? []).filter((p) => p.kind === 'post').sort((a, b) => a.name.localeCompare(b.name));
  const teams = byId(teamsQ.data);
  const [day, setDay] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ShiftDraft | null>(null);
  const [deleting, setDeleting] = useState(false);

  const refreshAlso = [keys.overview(event.id), keys.assignments(event.id)];
  const shiftCrud = useCrud(api.admin.shifts, keys.shifts(event.id), {
    saved: (s, input) => (input.id ? `Saved ${s.title}` : `${s.title} planned. Now add people.`),
    removed: 'Shift deleted',
    alsoRefresh: refreshAlso,
    onSaved: (s) => {
      setDraft(null);
      setOpenId(s.id);
    },
    onRemoved: () => {
      setDeleting(false);
      setOpenId(null);
    },
  });
  const assignCrud = useCrud(api.admin.assignments, keys.assignments(event.id), {
    saved: () => 'Added to the shift',
    removed: 'Removed from the shift',
    alsoRefresh: [keys.overview(event.id)],
  });

  const shifts = useMemo(() => shiftsQ.data ?? [], [shiftsQ.data]);
  const today = dayKey(new Date(now).toISOString());
  // Today is always offered (and opened first), even before any shift is planned for it.
  const days = useMemo(() => [...new Set([today, ...shifts.map((s) => dayKey(s.starts_at))])].sort(), [shifts, today]);
  const shownDay = day ?? today;
  const dayShifts = shifts.filter((s) => dayKey(s.starts_at) === shownDay);

  // Axis: the day's shifts, padded to whole hours; around "now" when the day is empty.
  const from = dayShifts.length ? Math.floor(Math.min(...dayShifts.map((s) => Date.parse(s.starts_at))) / HOUR) * HOUR : Math.floor(now / HOUR) * HOUR - 2 * HOUR;
  const to = dayShifts.length ? Math.ceil(Math.max(...dayShifts.map((s) => Date.parse(s.ends_at))) / HOUR) * HOUR : from + 12 * HOUR;

  const active = shifts.filter((s) => Date.parse(s.starts_at) <= now && now < Date.parse(s.ends_at));
  const onShift = assignments.filter((a) => active.some((s) => s.id === a.shift_id));
  const uncovered = active.filter((s) => !assignments.some((a) => a.shift_id === s.id && a.checked_in_at && !a.checked_out_at)).length;

  const openShift = openId ? (shifts.find((s) => s.id === openId) ?? null) : null;
  const firstTeam = teamsQ.data?.[0]?.id ?? '';
  const planAt = (postId: string | null, at: number) => {
    setOpenId(null);
    setDraft({ team_id: firstTeam, post_poi_id: postId, starts_at: new Date(at).toISOString(), ends_at: new Date(at + 4 * HOUR).toISOString() });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Set up"
        title="Shifts"
        subtitle="Who stands where, and when. Click a bar to edit it and add people, or an empty spot to plan a new one."
        actions={
          <>
            <div className="mr-4 flex gap-6 text-right">
              <BigStat value={active.length} label="shifts now" color="#39FF14" />
              <BigStat value={onShift.length} label="people on shift" color="#1EC8FF" />
              <BigStat value={uncovered} label="nobody in" color={uncovered ? '#FF5A6E' : '#6B5C99'} />
            </div>
            <Button variant="primary" onClick={() => planAt(null, Math.ceil(now / HOUR) * HOUR)}>
              <Plus className="size-4" /> New shift
            </Button>
          </>
        }
      />

      <Card>
        <CardHeader
          title="Timeline"
          subtitle={`${dayLabel(shownDay)} · ${dayShifts.length} shifts · the green line is now`}
          icon={<CalendarClock className="size-4" />}
          action={days.length > 1 ? <Segmented value={shownDay} onChange={setDay} options={days.map((d) => ({ value: d, label: dayLabel(d) }))} /> : undefined}
        />
        <div className="flex flex-wrap gap-x-4 gap-y-1 px-6 pb-3 text-xs text-muted">
          {(teamsQ.data ?? []).map((t) => (
            <span key={t.id} className="inline-flex items-center gap-1.5">
              <Dot color={t.color} /> {t.name}
            </span>
          ))}
        </div>
        <QueryState query={shiftsQ} loadingLabel="Loading shifts…">
          {() =>
            !posts.length && !shifts.length ? (
              <EmptyState title="No posts or shifts yet" icon={<CalendarClock className="size-7" />}>
                Add crew posts on the Map page, then plan shifts here.
              </EmptyState>
            ) : (
              <div className="pb-4">
                <ShiftTimeline
                  shifts={dayShifts}
                  posts={posts}
                  teams={teams}
                  assignments={assignments}
                  from={from}
                  to={to}
                  now={now}
                  selectedId={openId}
                  onSelect={(s) => {
                    setDraft(null);
                    setOpenId(s.id);
                  }}
                  onCreateAt={planAt}
                />
              </div>
            )
          }
        </QueryState>
      </Card>

      <AssignmentDialog
        open={openShift !== null || draft !== null}
        eventId={event.id}
        shift={openShift}
        draft={draft}
        teams={teamsQ.data ?? []}
        posts={posts}
        members={members}
        assignments={assignments}
        saving={shiftCrud.save.isPending}
        busyUserId={assignCrud.save.isPending ? (assignCrud.save.variables?.user_id ?? null) : assignCrud.remove.isPending ? (assignCrud.remove.variables?.user_id ?? null) : null}
        onSave={(input) => shiftCrud.save.mutate(input)}
        onDelete={() => setDeleting(true)}
        onAssign={(input) => assignCrud.save.mutate(input)}
        onUnassign={(input) => assignCrud.remove.mutate(input)}
        onClose={() => {
          setOpenId(null);
          setDraft(null);
        }}
      />
      <ConfirmDialog
        open={deleting}
        title="Delete shift?"
        description={openShift ? `${openShift.title} and its assignments disappear. The crew app stops showing it.` : undefined}
        loading={shiftCrud.remove.isPending}
        onConfirm={() => openShift && shiftCrud.remove.mutate(openShift.id)}
        onClose={() => setDeleting(false)}
      />
    </div>
  );
}
