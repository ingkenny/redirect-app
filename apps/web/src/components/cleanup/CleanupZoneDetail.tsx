'use client';
import { BadgeCheck, Check, ImageOff, UserPlus } from 'lucide-react';
import type { CleanupZoneProgress, CrewMember } from '@redirect/shared';
import { CLEANUP_COLOR, CLEANUP_TONE, timeAgo } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Initials } from '@/components/ui/Initials';
import { CLEANUP_LABEL } from './cleanupMeta';

function Photo({ url, label }: { url: string | null; label: string }) {
  return (
    <figure className="flex-1">
      {url ? (
        <img src={url} alt={`${label} photo`} className="aspect-[4/3] w-full rounded-xl object-cover ring-1 ring-line" />
      ) : (
        <div className="grid aspect-[4/3] w-full place-items-center rounded-xl bg-night/60 text-dim ring-1 ring-line/50">
          <ImageOff className="size-5" />
        </div>
      )}
      <figcaption className="mt-1 text-center text-[11px] uppercase tracking-wider text-dim">{label}</figcaption>
    </figure>
  );
}

/** What the people in one cleanup zone have done: checklist, photos, and the Verify action. */
export function CleanupZoneDetail({
  row,
  members,
  verifying,
  onVerify,
  onAssign,
}: {
  row: CleanupZoneProgress;
  members: Map<string, CrewMember>;
  verifying: boolean;
  onVerify: () => void;
  onAssign: () => void;
}) {
  const { cleanup_zone: cz, zone, assignments } = row;
  const status = cz.status;

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-3xl leading-none" style={{ color: CLEANUP_COLOR[status] }}>
            {zone.name}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <Badge tone={CLEANUP_TONE[status]}>{CLEANUP_LABEL[status]}</Badge>
            <span className="text-xs text-muted">
              {assignments.length}/{cz.required_volunteers} crew · {cz.checklist.length} checklist items
            </span>
          </div>
        </div>
        {status === 'done' ? (
          <Button loading={verifying} onClick={onVerify}>
            <BadgeCheck className="size-4" /> Verify
          </Button>
        ) : status === 'verified' ? (
          <Badge tone="ok">
            <BadgeCheck className="size-3.5" /> Checked by a lead
          </Badge>
        ) : null}
      </div>
      {status !== 'done' && status !== 'verified' && (
        <p className="text-xs text-dim">Verify unlocks when every volunteer has ticked the checklist and uploaded an “after” photo.</p>
      )}

      {assignments.length === 0 ? (
        <div className="rounded-2xl bg-night/50 p-4 text-sm text-muted ring-1 ring-line/50">
          <p>Nobody is assigned to this zone yet.</p>
          <Button size="sm" className="mt-3" onClick={onAssign}>
            <UserPlus className="size-3.5" /> Assign crew
          </Button>
        </div>
      ) : (
        <ul className="space-y-3">
          {assignments.map((a) => {
            const name = members.get(a.user_id)?.profile.display_name ?? 'Crew member';
            const done = cz.checklist.filter((c) => a.checklist_state[c.id]).length;
            return (
              <li key={a.id} className="rounded-2xl bg-night/50 p-4 ring-1 ring-line/50">
                <div className="flex items-center gap-3">
                  <Initials name={name} color={CLEANUP_COLOR[a.status]} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-ink">{name}</p>
                    <p className="text-xs text-dim">
                      {done}/{cz.checklist.length} ticked{a.done_at ? ` · done ${timeAgo(a.done_at)}` : ''}
                    </p>
                  </div>
                  <Badge tone={CLEANUP_TONE[a.status]}>{CLEANUP_LABEL[a.status]}</Badge>
                </div>
                <ul className="mt-3 grid gap-1 sm:grid-cols-2">
                  {cz.checklist.map((c) => {
                    const ok = !!a.checklist_state[c.id];
                    return (
                      <li key={c.id} className={`flex items-center gap-2 text-xs ${ok ? 'text-ink' : 'text-dim'}`}>
                        <span className={`grid size-4 shrink-0 place-items-center rounded-full ring-1 ${ok ? 'bg-ok text-night ring-ok' : 'ring-line'}`}>
                          {ok && <Check className="size-3" />}
                        </span>
                        <span className="truncate">{c.label}</span>
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-3 flex gap-3">
                  <Photo url={a.before_photo_url} label="Before" />
                  <Photo url={a.after_photo_url} label="After" />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
