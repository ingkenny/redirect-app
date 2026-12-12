'use client';
import { useState } from 'react';
import { Check, Search } from 'lucide-react';
import type { CleanupAssignment, CleanupZoneProgress, CrewMember } from '@redirect/shared';
import { ROLE_NAME } from '@/lib/alerts';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Field';
import { Initials } from '@/components/ui/Initials';
import { cleanupCrew } from './cleanupMeta';

/**
 * Side panel to pick who cleans a zone. Ticking a person creates the assignment,
 * unticking removes it. Shows where else each person is already sent.
 */
export function CleanupAssignDialog({
  row,
  allRows,
  members,
  busyUserId,
  onClose,
  onAssign,
  onUnassign,
}: {
  row: CleanupZoneProgress | null;
  allRows: CleanupZoneProgress[];
  members: CrewMember[];
  busyUserId: string | null;
  onClose: () => void;
  onAssign: (userId: string) => void;
  onUnassign: (assignment: CleanupAssignment) => void;
}) {
  const [q, setQ] = useState('');
  if (!row) return null;
  const { cleanup_zone: cz, zone, assignments } = row;
  const mine = new Map(assignments.map((a) => [a.user_id, a]));
  // user id -> names of the other zones they clean
  const elsewhere = new Map<string, string[]>();
  for (const r of allRows) {
    if (r.cleanup_zone.id === cz.id) continue;
    for (const a of r.assignments) elsewhere.set(a.user_id, [...(elsewhere.get(a.user_id) ?? []), r.zone.name]);
  }
  const needle = q.trim().toLowerCase();
  // Assigned people first, then free ones, then those busy in other zones.
  const rank = (m: CrewMember) => (mine.has(m.profile.id) ? 0 : elsewhere.has(m.profile.id) ? 2 : 1);
  const crew = cleanupCrew(members)
    .filter((m) => !needle || m.profile.display_name.toLowerCase().includes(needle))
    .sort((a, b) => rank(a) - rank(b) || a.profile.display_name.localeCompare(b.profile.display_name));
  const short = cz.required_volunteers - assignments.length;

  return (
    <Dialog
      open
      variant="side"
      onClose={onClose}
      title={`Crew for ${zone.name}`}
      description={
        short > 0
          ? `${assignments.length} of ${cz.required_volunteers} assigned. ${short} more needed.`
          : `${assignments.length} of ${cz.required_volunteers} assigned. The zone is fully staffed.`
      }
      footer={<Button onClick={onClose}>Done</Button>}
    >
      <div className="space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-dim" />
          <Input className="pl-10" placeholder="Search crew" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <ul className="space-y-2">
          {crew.map((m) => {
            const a = mine.get(m.profile.id);
            const other = elsewhere.get(m.profile.id);
            const busy = busyUserId === m.profile.id;
            return (
              <li key={m.profile.id}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => (a ? onUnassign(a) : onAssign(m.profile.id))}
                  className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left ring-1 transition disabled:opacity-60 ${
                    a ? 'bg-neon/10 ring-neon/60' : 'bg-night/50 ring-line/50 hover:ring-dim'
                  }`}
                >
                  <Initials name={m.profile.display_name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-ink">{m.profile.display_name}</p>
                    <p className="truncate text-xs text-dim">{other ? `Also on ${other.join(', ')}` : 'Free'}</p>
                  </div>
                  <Badge>{ROLE_NAME[m.membership.role]}</Badge>
                  <span
                    aria-hidden
                    className={`grid size-6 place-items-center rounded-full ring-1 ${a ? 'bg-neon text-night ring-neon' : 'ring-line text-transparent'}`}
                  >
                    <Check className="size-4" />
                  </span>
                </button>
              </li>
            );
          })}
          {crew.length === 0 && <li className="text-sm text-dim">Nobody matches “{q}”.</li>}
        </ul>
      </div>
    </Dialog>
  );
}
