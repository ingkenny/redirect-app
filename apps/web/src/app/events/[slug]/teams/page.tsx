'use client';
import { useState } from 'react';
import { Crown, Pencil, Phone, Plus, Trash2, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { useCrud } from '@/lib/crud';
import { ROLE_NAME } from '@/lib/alerts';
import { useEvent } from '@/lib/event-context';
import { keys } from '@/lib/keys';
import { useMembers, useTeams } from '@/lib/queries';
import type { CrewMember, Team } from '@redirect/shared';
import { Badge } from '@/components/ui/Badge';
import { BigStat } from '@/components/ui/BigStat';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Initials } from '@/components/ui/Initials';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, QueryState } from '@/components/ui/States';
import { TeamDialog } from '@/components/teams/TeamDialog';

export default function TeamsPage() {
  const { event } = useEvent();
  const teamsQ = useTeams();
  const members = useMembers().data ?? [];
  const [editing, setEditing] = useState<Team | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Team | null>(null);

  const { save, remove } = useCrud(api.admin.teams, keys.teams(event.id), {
    saved: (t, input) => (input.id ? `Saved ${t.name}` : `Team ${t.name} created`),
    removed: 'Team deleted',
    alsoRefresh: [keys.members(event.id), keys.overview(event.id)],
    onSaved: () => setEditing(null),
    onRemoved: () => setDeleting(null),
  });

  const teams = teamsQ.data ?? [];
  const byTeam = (id: string | null) => members.filter((m) => m.membership.team_id === id && m.membership.role !== 'organizer');
  // Sellers run stands, not teams: they get their own card instead of "No team".
  const sellers = byTeam(null).filter((m) => m.membership.role === 'seller');
  const noTeam = byTeam(null).filter((m) => m.membership.role !== 'seller');
  const crew = members.filter((m) => m.membership.role !== 'organizer');

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Set up"
        title="Teams"
        subtitle="Who works together, who leads them. People join a team with an invite code."
        actions={
          <>
            <div className="mr-4 flex gap-6 text-right">
              <BigStat value={teams.length} label="teams" color="#FF2BD6" />
              <BigStat value={crew.length} label="crew" color="#1EC8FF" />
            </div>
            <Button variant="primary" onClick={() => setEditing('new')}>
              <Plus className="size-4" /> New team
            </Button>
          </>
        }
      />

      <QueryState query={teamsQ} loadingLabel="Loading teams…">
        {() =>
          !teams.length ? (
            <Card>
              <EmptyState title="No teams yet" icon={<Users className="size-7" />}>
                Create a team, then hand out an invite code for it.
              </EmptyState>
            </Card>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {teams.map((t) => (
                <TeamCard key={t.id} team={t} members={byTeam(t.id)} onEdit={() => setEditing(t)} onDelete={() => setDeleting(t)} />
              ))}
              {sellers.length > 0 && <TeamCard team={null} title="Sellers" members={sellers} />}
              {noTeam.length > 0 && <TeamCard team={null} members={noTeam} />}
            </div>
          )
        }
      </QueryState>

      <TeamDialog
        open={editing !== null}
        eventId={event.id}
        team={editing === 'new' ? null : editing}
        members={members}
        usedColors={teams.map((t) => t.color)}
        saving={save.isPending}
        onSave={(input) => save.mutate(input)}
        onClose={() => setEditing(null)}
      />
      <ConfirmDialog
        open={deleting !== null}
        title="Delete team?"
        description={deleting ? `${deleting.name} disappears. Its people stay in the event without a team.` : undefined}
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id)}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

function TeamCard({
  team,
  title = 'No team',
  members,
  onEdit,
  onDelete,
}: {
  team: Team | null;
  /** Heading of a card without a team. */
  title?: string;
  members: CrewMember[];
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const color = team?.color ?? '#6B5C99';
  const lead = team ? members.find((m) => m.profile.id === team.lead_id) : undefined;
  const sorted = [...members].sort(
    (a, b) => Number(b.profile.id === team?.lead_id) - Number(a.profile.id === team?.lead_id) || a.profile.display_name.localeCompare(b.profile.display_name),
  );
  return (
    <section className="poster-panel overflow-hidden rounded-2xl">
      <div aria-hidden className="h-1.5" style={{ background: color, boxShadow: `0 0 16px ${color}` }} />
      <header className="flex items-start justify-between gap-3 px-5 pt-4 pb-3">
        <div className="min-w-0">
          <h3 className="font-display truncate text-3xl" style={{ color }}>
            {team?.name ?? title}
          </h3>
          <p className="text-xs text-dim">
            {members.length === 1 ? '1 person' : `${members.length} people`}
            {team && (lead ? ` · led by ${lead.profile.display_name}` : ' · no lead yet')}
          </p>
        </div>
        {team && (
          <div className="flex gap-1">
            <Button size="sm" variant="ghost" onClick={onEdit} aria-label={`Edit ${team.name}`}>
              <Pencil className="size-3.5" />
            </Button>
            <Button size="sm" variant="ghost" onClick={onDelete} aria-label={`Delete ${team.name}`} className="hover:text-bad">
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        )}
      </header>
      {sorted.length ? (
        <ul className="px-3 pb-4">
          {sorted.map((m) => (
            <li key={m.profile.id} className="flex items-center gap-3 rounded-2xl px-2 py-1.5">
              <Initials name={m.profile.display_name} color={color} />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 truncate text-sm font-semibold">
                  {m.profile.display_name}
                  {m.profile.id === team?.lead_id && <Crown className="size-3.5 text-warn" aria-label="Team lead" />}
                </p>
                {m.profile.phone && (
                  <a href={`tel:${m.profile.phone}`} className="inline-flex items-center gap-1 text-xs text-dim hover:text-neon">
                    <Phone className="size-3" /> {m.profile.phone}
                  </a>
                )}
              </div>
              <Badge tone={m.membership.role === 'lead' ? 'accent' : 'neutral'}>{ROLE_NAME[m.membership.role]}</Badge>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-5 pb-5 text-sm text-dim">Nobody yet. Share an invite code for this team.</p>
      )}
    </section>
  );
}
