'use client';
import { Phone, Users } from 'lucide-react';
import type { TeamMemberStatus } from '@redirect/shared';
import { useTeamStatus } from '@/lib/crew';
import { useEvent } from '@/lib/event-context';
import { clock, titleCase } from '@/lib/format';
import { useNow } from '@/lib/use-now';
import { Badge, Dot } from '@/components/ui/Badge';
import { BigStat } from '@/components/ui/BigStat';
import { Card, CardHeader } from '@/components/ui/Card';
import { Initials } from '@/components/ui/Initials';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, QueryState } from '@/components/ui/States';

const ROLE_RANK: Record<string, number> = { lead: 0, staff: 1, volunteer: 2 };

export default function MyTeamPage() {
  const { membership } = useEvent();
  const isLead = membership.role === 'lead' && !!membership.team_id;
  const statusQ = useTeamStatus(membership.team_id, isLead);

  if (!isLead) {
    return (
      <div>
        <PageHeader eyebrow="Staff" title="My team" />
        <Card className="p-6">
          <EmptyState title="Team leads only" icon={<Users className="size-8" />}>
            Your team lead sees who is on shift. You can find their number on My shift.
          </EmptyState>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Team lead"
        title="My team"
        subtitle="Who is on shift, who checked in, and how many tasks each person has open. Updates live."
      />
      <QueryState query={statusQ} loadingLabel="Loading your team…">
        {({ team, members }) => {
          const onShift = members.filter((m) => m.current_shift).length;
          const checkedIn = members.filter((m) => m.checked_in).length;
          const open = members.reduce((n, m) => n + m.open_tasks, 0);
          const sorted = [...members].sort(
            (a, b) =>
              Number(b.checked_in) - Number(a.checked_in) ||
              (ROLE_RANK[a.role] ?? 9) - (ROLE_RANK[b.role] ?? 9) ||
              a.profile.display_name.localeCompare(b.profile.display_name),
          );
          return (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <Card className="p-5">
                  <BigStat label="On shift now" value={`${onShift}/${members.length}`} color="#39FF14" />
                </Card>
                <Card className="p-5">
                  <BigStat label="Checked in" value={checkedIn} color="#1EC8FF" />
                </Card>
                <Card className="p-5">
                  <BigStat label="Open tasks" value={open} color="#FF2BD6" />
                </Card>
              </div>
              <Card>
                <CardHeader
                  title={
                    <span className="flex items-center gap-2">
                      <Dot color={team.color} />
                      {team.name}
                    </span>
                  }
                  subtitle={`${members.length} people`}
                />
                <ul className="divide-y divide-line/40 px-6 pb-4">
                  {sorted.map((m) => (
                    <MemberRow key={m.profile.id} m={m} color={team.color} me={m.profile.id === membership.user_id} />
                  ))}
                </ul>
              </Card>
            </div>
          );
        }}
      </QueryState>
    </div>
  );
}

function MemberRow({ m, color, me }: { m: TeamMemberStatus; color: string; me: boolean }) {
  const now = useNow(30_000);
  const s = m.current_shift;
  const live = s && now >= new Date(s.starts_at).getTime() && now < new Date(s.ends_at).getTime();

  return (
    <li className="flex flex-wrap items-center gap-4 py-4">
      <Initials name={m.profile.display_name} color={color} size={40} />
      <div className="min-w-44 flex-1">
        <p className="font-semibold text-ink">
          {m.profile.display_name} {me && <span className="text-sm text-dim">(you)</span>}
        </p>
        <p className="text-xs text-dim">{titleCase(m.role)}</p>
      </div>
      <div className="min-w-52 flex-1 text-sm">
        {s ? (
          <>
            <p className="font-semibold text-muted">{s.title}</p>
            <p className="text-xs text-dim tabular-nums">
              {clock(s.starts_at)} – {clock(s.ends_at)} {live ? '· on now' : '· later'}
            </p>
          </>
        ) : (
          <p className="text-dim">No shift now</p>
        )}
      </div>
      <div className="flex w-36 justify-start">
        {m.checked_in ? <Badge tone="ok">Checked in</Badge> : live ? <Badge tone="warn">Not checked in</Badge> : <Badge>Off</Badge>}
      </div>
      <div className="w-24 text-sm tabular-nums">
        <span className={m.open_tasks ? 'font-bold text-ink' : 'text-dim'}>{m.open_tasks}</span>
        <span className="text-dim"> open</span>
      </div>
      <div className="w-40 text-right">
        {m.profile.phone && !me ? (
          <a
            href={`tel:${m.profile.phone}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-raised/80 px-3 py-1.5 text-xs font-semibold text-ink ring-1 ring-line hover:bg-raised"
          >
            <Phone className="size-3.5 text-neon" aria-hidden />
            {m.profile.phone}
          </a>
        ) : null}
      </div>
    </li>
  );
}
