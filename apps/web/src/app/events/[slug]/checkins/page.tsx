'use client';
import { useState } from 'react';
import { UserCheck } from 'lucide-react';
import { dayKey } from '@redirect/shared';
import { CHECKIN_META, checkinRows, delayLabel, formatMinutes, GRACE_MIN, type CheckinStatus } from '@/lib/checkins';
import { clock, dayLabel } from '@/lib/format';
import { useNow } from '@/lib/use-now';
import { byId, useAssignments, useMembers, usePois, useShifts, useTeams } from '@/lib/queries';
import { Badge, Dot } from '@/components/ui/Badge';
import { BigStat } from '@/components/ui/BigStat';
import { Card, CardHeader } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState, ErrorState, Loading } from '@/components/ui/States';

type Scope = 'now' | 'all';
type Filter = 'all' | 'late' | 'missing' | 'on_time';

const FILTERS: { value: Filter; label: string; color?: string }[] = [
  { value: 'all', label: 'Everyone' },
  { value: 'missing', label: 'Not checked in', color: '#FF5A6E' },
  { value: 'late', label: 'Late', color: '#FFC53D' },
  { value: 'on_time', label: 'On time', color: '#2EF59A' },
];

/** "Not checked in" also covers the people who never came to a shift that is over. */
const MATCHES: Record<Filter, (s: CheckinStatus) => boolean> = {
  all: () => true,
  missing: (s) => s === 'missing' || s === 'no_show',
  late: (s) => s === 'late',
  on_time: (s) => s === 'on_time',
};

// Who checked in at their post, and how late compared with the shift start. Opened from the Live ops tile.
export default function CheckinsPage() {
  const now = useNow(30_000);
  const [scope, setScope] = useState<Scope>('now');
  const [filter, setFilter] = useState<Filter>('all');
  const shiftsQ = useShifts();
  const assignmentsQ = useAssignments();
  const membersQ = useMembers();
  const teamsQ = useTeams();
  const poisQ = usePois();

  const queries = [shiftsQ, assignmentsQ, membersQ, teamsQ, poisQ];
  const error = queries.find((q) => q.error)?.error;
  const loading = queries.some((q) => q.isLoading);

  const teams = byId(teamsQ.data);
  const pois = byId(poisQ.data);
  const people = new Map((membersQ.data ?? []).map((m) => [m.profile.id, m.profile.display_name]));

  const all = checkinRows(shiftsQ.data ?? [], assignmentsQ.data ?? [], now);
  const inScope = scope === 'now' ? all.filter((r) => r.live) : all;
  const rows = inScope.filter((r) => MATCHES[filter](r.status));

  const checkedIn = inScope.filter((r) => r.delayMin !== null);
  const late = checkedIn.filter((r) => r.status === 'late');
  const missing = inScope.filter((r) => r.status === 'missing' || r.status === 'no_show');
  const avgLate = late.length ? Math.round(late.reduce((sum, r) => sum + (r.delayMin ?? 0), 0) / late.length) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Crew"
        title="Check-ins"
        subtitle={`Who is at their post and how late they checked in compared with the shift start. Up to ${GRACE_MIN} min after the start counts as on time.`}
        actions={
          <Segmented<Scope>
            label="Shifts"
            value={scope}
            onChange={setScope}
            options={[
              { value: 'now', label: 'On shift now' },
              { value: 'all', label: 'All shifts' },
            ]}
          />
        }
      />

      <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
        <BigStat value={`${checkedIn.length}/${inScope.length}`} label="Checked in" color="#1EC8FF" />
        <BigStat value={missing.length} label="Not checked in" color={missing.length ? '#FF5A6E' : '#2EF59A'} />
        <BigStat value={late.length} label={`Late (over ${GRACE_MIN} min)`} color={late.length ? '#FFC53D' : '#2EF59A'} />
        <BigStat value={late.length ? formatMinutes(avgLate) : '—'} label="Average delay when late" color="#FF2BD6" />
      </div>

      <Card>
        <CardHeader
          title={scope === 'now' ? 'On shift now' : 'All shifts'}
          subtitle="Not checked in first, then the latest arrivals"
          icon={<UserCheck className="size-4" />}
          action={<Segmented<Filter> size="sm" label="Status" value={filter} onChange={setFilter} options={FILTERS} />}
        />
        <div className="overflow-x-auto px-3 pb-3">
          {error ? (
            <ErrorState error={error} onRetry={() => queries.forEach((q) => q.refetch())} />
          ) : loading ? (
            <Loading label="Loading shifts…" />
          ) : rows.length === 0 ? (
            <EmptyState title={inScope.length ? 'Nobody matches this filter' : scope === 'now' ? 'Nobody is on shift right now' : 'No shifts yet'}>
              {inScope.length ? 'Pick another status above.' : 'Shifts and assignments are set on the Shifts page.'}
            </EmptyState>
          ) : (
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="text-left text-[11px] font-bold tracking-wider text-dim uppercase">
                  <th className="px-3 py-2 font-bold">Person</th>
                  <th className="px-3 py-2 font-bold">Post</th>
                  <th className="px-3 py-2 font-bold">Shift</th>
                  <th className="px-3 py-2 font-bold">Checked in</th>
                  <th className="px-3 py-2 font-bold">Delay</th>
                  <th className="px-3 py-2 text-right font-bold">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const team = teams.get(r.shift.team_id);
                  const post = (r.shift.post_poi_id && pois.get(r.shift.post_poi_id)?.name.replace(/^Post:\s*/, '')) || r.shift.title;
                  const meta = CHECKIN_META[r.status];
                  return (
                    <tr key={r.key} className="border-t border-line/40 transition-colors hover:bg-raised/40">
                      <td className="px-3 py-2.5">
                        <p className="font-semibold text-ink">{people.get(r.userId) ?? 'Unknown'}</p>
                        {team && (
                          <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-dim">
                            <Dot color={team.color} className="size-2" />
                            {team.name}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-muted">{post}</td>
                      <td className="px-3 py-2.5 whitespace-nowrap text-muted tabular-nums">
                        {scope === 'all' && <span className="mr-1.5 text-dim">{dayLabel(dayKey(r.shift.starts_at))}</span>}
                        {clock(r.shift.starts_at)}–{clock(r.shift.ends_at)}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap tabular-nums">
                        {r.checkedInAt ? (
                          <>
                            <span className="text-ink">{clock(r.checkedInAt)}</span>
                            {r.checkedOutAt && <span className="ml-1.5 text-xs text-dim">out {clock(r.checkedOutAt)}</span>}
                          </>
                        ) : (
                          <span className="text-dim">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {r.delayMin !== null ? (
                          <span className={r.status === 'late' ? 'font-semibold text-warn' : 'text-ok'}>{delayLabel(r.delayMin)}</span>
                        ) : r.status === 'missing' ? (
                          <span className="font-semibold text-bad">Shift started {formatMinutes(Math.round((now - new Date(r.shift.starts_at).getTime()) / 60_000))} ago</span>
                        ) : r.status === 'upcoming' ? (
                          <span className="text-dim">Starts at {clock(r.shift.starts_at)}</span>
                        ) : (
                          <span className="text-bad">Never checked in</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </Card>
    </div>
  );
}
