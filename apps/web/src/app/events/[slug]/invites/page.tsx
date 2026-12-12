'use client';
import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { toast } from 'sonner';
import { Copy, Maximize2, Pencil, Plus, Ticket, Trash2 } from 'lucide-react';
import type { InviteCode, Team } from '@redirect/shared';
import { api } from '@/lib/api';
import { useCrud } from '@/lib/crud';
import { ROLE_NAME } from '@/lib/alerts';
import { useEvent } from '@/lib/event-context';
import { keys } from '@/lib/keys';
import { byId, useInvites, useTeams } from '@/lib/queries';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Dialog } from '@/components/ui/Dialog';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, QueryState } from '@/components/ui/States';
import { InviteDialog } from '@/components/invites/InviteDialog';

export default function InvitesPage() {
  const { event } = useEvent();
  const invitesQ = useInvites();
  const teamsQ = useTeams();
  const teams = byId(teamsQ.data);
  const [editing, setEditing] = useState<InviteCode | 'new' | null>(null);
  const [deleting, setDeleting] = useState<InviteCode | null>(null);
  const [presenting, setPresenting] = useState<InviteCode | null>(null);

  const { save, remove } = useCrud(api.admin.inviteCodes, keys.invites(event.id), {
    saved: (c, input) => (input.code ? `Saved ${c.code}` : `Code ${c.code} is ready`),
    removed: 'Code deleted. Nobody new can join with it.',
    onSaved: () => setEditing(null),
    onRemoved: () => setDeleting(null),
  });

  const copy = (code: string) => {
    void navigator.clipboard?.writeText(code);
    toast.success(`${code} copied`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Set up"
        title="Invites"
        subtitle="One code per role and team. Crew type it (or scan it) after signing in, and land in the right team."
        actions={
          <Button variant="primary" onClick={() => setEditing('new')}>
            <Plus className="size-4" /> New code
          </Button>
        }
      />

      <QueryState query={invitesQ} loadingLabel="Loading codes…">
        {(invites) =>
          !invites.length ? (
            <Card>
              <EmptyState title="No codes yet" icon={<Ticket className="size-7" />}>
                Create one per team and role, then show it at the crew briefing.
              </EmptyState>
            </Card>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {[...invites]
                .sort((a, b) => a.code.localeCompare(b.code))
                .map((c) => (
                  <InviteCard
                    key={c.code}
                    invite={c}
                    team={c.team_id ? teams.get(c.team_id) : undefined}
                    onPresent={() => setPresenting(c)}
                    onCopy={() => copy(c.code)}
                    onEdit={() => setEditing(c)}
                    onDelete={() => setDeleting(c)}
                  />
                ))}
            </div>
          )
        }
      </QueryState>

      <InviteDialog
        open={editing !== null}
        eventId={event.id}
        invite={editing === 'new' ? null : editing}
        teams={teamsQ.data ?? []}
        saving={save.isPending}
        onSave={(input) => save.mutate(input)}
        onClose={() => setEditing(null)}
      />
      <ConfirmDialog
        open={deleting !== null}
        title={`Delete ${deleting?.code ?? 'code'}?`}
        description="People who already joined stay. Nobody new can join with it."
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.code)}
        onClose={() => setDeleting(null)}
      />
      <Dialog open={presenting !== null} onClose={() => setPresenting(null)} title="Join the crew" width="w-full max-w-2xl">
        {presenting && (
          <div className="flex flex-col items-center gap-6 py-4 text-center">
            <div className="rounded-3xl bg-white p-5">
              <QRCodeSVG value={presenting.code} size={320} level="M" />
            </div>
            <p className="font-display neon-text text-7xl tracking-wider">{presenting.code}</p>
            <p className="text-muted">
              Open Redirect → <b className="text-ink">I&apos;m crew</b> → sign in → enter this code
            </p>
            <InviteMeta invite={presenting} team={presenting.team_id ? teams.get(presenting.team_id) : undefined} />
          </div>
        )}
      </Dialog>
    </div>
  );
}

function InviteMeta({ invite, team }: { invite: InviteCode; team: Team | undefined }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <Badge tone={invite.role === 'organizer' ? 'bad' : invite.role === 'lead' ? 'accent' : 'info'}>{ROLE_NAME[invite.role]}</Badge>
      {team && (
        <Badge>
          <span className="size-2 rounded-full" style={{ background: team.color }} /> {team.name}
        </Badge>
      )}
    </div>
  );
}

function InviteCard({
  invite: c,
  team,
  onPresent,
  onCopy,
  onEdit,
  onDelete,
}: {
  invite: InviteCode;
  team: Team | undefined;
  onPresent: () => void;
  onCopy: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const full = c.max_uses !== null && c.used_count >= c.max_uses;
  const pct = c.max_uses ? Math.min(100, (c.used_count / c.max_uses) * 100) : 0;
  return (
    <section className={`poster-panel overflow-hidden rounded-3xl ${full ? 'opacity-60' : ''}`}>
      <div aria-hidden className="h-1.5" style={{ background: team?.color ?? '#FF2BD6' }} />
      <div className="flex gap-4 p-5">
        <button type="button" onClick={onPresent} className="shrink-0 rounded-2xl bg-white p-2 transition hover:scale-105" aria-label={`Show ${c.code} full screen`}>
          <QRCodeSVG value={c.code} size={96} level="M" />
        </button>
        <div className="min-w-0 flex-1 space-y-2">
          <p className="font-display truncate text-3xl tracking-wide text-neon">{c.code}</p>
          <div className="flex flex-wrap gap-1.5">
            <Badge tone={c.role === 'organizer' ? 'bad' : c.role === 'lead' ? 'accent' : 'info'}>{ROLE_NAME[c.role]}</Badge>
            <Badge>
              {team && <span className="size-2 rounded-full" style={{ background: team.color }} />}
              {team?.name ?? 'No team'}
            </Badge>
            {full && <Badge tone="warn">Used up</Badge>}
          </div>
          <div>
            <p className="text-xs text-dim">
              Used <b className="text-ink tabular-nums">{c.used_count}</b>
              {c.max_uses ? ` / ${c.max_uses}` : ' · unlimited'}
            </p>
            {c.max_uses && (
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-night">
                <div className="h-full rounded-full bg-neon" style={{ width: `${pct}%` }} />
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="flex gap-1 border-t border-line/50 px-3 py-2">
        <Button size="sm" variant="ghost" onClick={onPresent}>
          <Maximize2 className="size-3.5" /> Show
        </Button>
        <Button size="sm" variant="ghost" onClick={onCopy}>
          <Copy className="size-3.5" /> Copy
        </Button>
        <Button size="sm" variant="ghost" onClick={onEdit} className="ml-auto" aria-label={`Edit ${c.code}`}>
          <Pencil className="size-3.5" />
        </Button>
        <Button size="sm" variant="ghost" onClick={onDelete} aria-label={`Delete ${c.code}`} className="hover:text-bad">
          <Trash2 className="size-3.5" />
        </Button>
      </div>
    </section>
  );
}
