'use client';
import { isNow } from '@redirect/shared';
import Link from 'next/link';
import { ArrowRight, UserCheck } from 'lucide-react';
import { useEvent } from '@/lib/event-context';
import { isOnSite } from '@/lib/coverage';
import { clock, timeAgo } from '@/lib/format';
import { byId, useAssignments, useMembers, usePois, useShifts, useTeams } from '@/lib/queries';
import { Badge, Dot } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState, ErrorState, Loading } from '@/components/ui/States';

type Row = {
  key: string;
  name: string;
  team: { name: string; color: string } | null;
  post: string;
  time: string;
  state: 'in' | 'out' | 'missing';
  since: string | null;
};

const ORDER = { missing: 0, in: 1, out: 2 } as const;

/** Everyone on a shift right now and whether they checked in at their post (live). */
export function CheckinTable() {
  const { event } = useEvent();
  const shiftsQ = useShifts();
  const assignmentsQ = useAssignments();
  const membersQ = useMembers();
  const teamsQ = useTeams();
  const poisQ = usePois();

  const queries = [shiftsQ, assignmentsQ, membersQ, teamsQ, poisQ];
  const error = queries.find((q) => q.error)?.error;
  const loading = queries.some((q) => q.isLoading);

  const now = Date.now();
  const current = (shiftsQ.data ?? []).filter((s) => isNow(s, now));
  const shiftById = byId(current);
  const teams = byId(teamsQ.data);
  const pois = byId(poisQ.data);
  const people = new Map((membersQ.data ?? []).map((m) => [m.profile.id, m.profile.display_name]));

  const rows: Row[] = (assignmentsQ.data ?? [])
    .filter((a) => shiftById.has(a.shift_id))
    .map((a) => {
      const s = shiftById.get(a.shift_id)!;
      const team = teams.get(s.team_id);
      return {
        key: `${a.shift_id}:${a.user_id}`,
        name: people.get(a.user_id) ?? 'Unknown',
        team: team ? { name: team.name, color: team.color } : null,
        post: (s.post_poi_id && pois.get(s.post_poi_id)?.name.replace(/^Post:\s*/, '')) || s.title,
        time: `${clock(s.starts_at)}–${clock(s.ends_at)}`,
        state: isOnSite(a) ? 'in' : a.checked_out_at ? 'out' : 'missing',
        since: a.checked_out_at ?? a.checked_in_at,
      } satisfies Row;
    })
    .sort((x, y) => ORDER[x.state] - ORDER[y.state] || x.name.localeCompare(y.name));

  const checkedIn = rows.filter((r) => r.state === 'in').length;

  return (
    <Card>
      <CardHeader
        title="Check-ins"
        subtitle={`${checkedIn} of ${rows.length} people on shift are at their post`}
        icon={<UserCheck className="size-4" />}
        action={
          <Link href={`/events/${event.slug}/checkins`} className="inline-flex items-center gap-1 text-xs font-bold tracking-wider text-neon uppercase hover:underline">
            Delays <ArrowRight className="size-3.5" />
          </Link>
        }
      />
      <div className="px-3 pb-3">
        {error ? (
          <ErrorState error={error} onRetry={() => queries.forEach((q) => q.refetch())} />
        ) : loading ? (
          <Loading label="Loading shifts…" />
        ) : rows.length === 0 ? (
          <EmptyState title="Nobody is on shift right now">Shifts and assignments are set on the Shifts page.</EmptyState>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] font-bold tracking-wider text-dim uppercase">
                <th className="px-3 py-2 font-bold">Shift • Person</th>
                <th className="px-3 py-2 font-bold">Team</th>
                <th className="px-3 py-2 font-bold">Post</th>
                <th className="px-3 py-2 text-right font-bold">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} className="border-t border-line/40 transition-colors hover:bg-raised/40">
                  <td className="px-3 py-2.5">
                    <span className="font-display text-lg">
                      <span className="text-neon">{r.time}</span>
                      <span className="mx-2 text-magenta">•</span>
                      <span className="text-ink">{r.name}</span>
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    {r.team ? (
                      <span className="inline-flex items-center gap-2 text-muted">
                        <Dot color={r.team.color} />
                        {r.team.name}
                      </span>
                    ) : (
                      <span className="text-dim">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-muted">{r.post}</td>
                  <td className="px-3 py-2.5 text-right">
                    {r.state === 'in' ? (
                      <Badge tone="ok">In · {timeAgo(r.since)}</Badge>
                    ) : r.state === 'out' ? (
                      <Badge>Checked out</Badge>
                    ) : (
                      <Badge tone="bad">Not checked in</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Card>
  );
}
