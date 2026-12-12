'use client';
import { useState, type ReactNode } from 'react';
import { ROLES, type AlertAudience, type Role } from '@redirect/shared';
import { Globe2, Target, Users } from 'lucide-react';
import { ROLE_LABEL } from '@/lib/alerts';
import { useTeams, useZones } from '@/lib/queries';
import { Chip } from '@/components/ui/Chip';
import { VenueCanvas } from '@/components/map/VenueCanvas';

type Mode = 'crew' | 'targeted' | 'public';

export function audienceMode(a: AlertAudience): Mode {
  if (a.is_public) return 'public';
  return a.roles?.length || a.team_ids?.length || a.zone_ids?.length ? 'targeted' : 'crew';
}

const MODES: { value: Mode; label: string; hint: string; icon: typeof Users }[] = [
  { value: 'crew', label: 'Whole crew', hint: 'Every organizer, lead, staff and volunteer', icon: Users },
  { value: 'targeted', label: 'Targeted', hint: 'Only the roles, teams or zones you pick', icon: Target },
  { value: 'public', label: 'Public', hint: 'Fans and crew: shows in the fan News feed', icon: Globe2 },
];

function toggle<T>(list: T[] | undefined, item: T): T[] {
  const l = list ?? [];
  return l.includes(item) ? l.filter((x) => x !== item) : [...l, item];
}

/** Who gets the alert: whole crew, a targeted slice (AND across roles, teams and zones), or the public. */
export function AudiencePicker({ value, onChange }: { value: AlertAudience; onChange: (a: AlertAudience) => void }) {
  const teams = useTeams().data ?? [];
  const zones = useZones().data ?? [];
  const mode = audienceMode(value);
  // "Targeted" with nothing picked yet stays on the targeted tab (the audience equals "whole crew").
  const [targetedOpen, setTargetedOpen] = useState(mode === 'targeted');
  const showTargeted = mode === 'targeted' || targetedOpen;

  function setMode(m: Mode) {
    setTargetedOpen(m === 'targeted');
    if (m === 'public') onChange({ is_public: true });
    else if (m === 'crew') onChange({});
    else onChange({ ...value, is_public: false });
  }

  const selectedZones = new Set(value.zone_ids ?? []);
  const current: Mode = showTargeted && mode !== 'public' ? 'targeted' : mode;

  return (
    <div className="space-y-4">
      <div role="radiogroup" aria-label="Audience" className="grid gap-2 sm:grid-cols-3">
        {MODES.map(({ value: m, label, hint, icon: Icon }) => {
          const active = current === m;
          return (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setMode(m)}
              className={`rounded-2xl border-[1.5px] p-3 text-left transition-colors ${
                active ? 'border-neon bg-neon/10 shadow-[0_0_18px_-8px] shadow-neon' : 'border-line/60 bg-night/50 hover:border-dim'
              }`}
            >
              <span className={`flex items-center gap-2 font-display text-lg whitespace-nowrap ${active ? 'text-neon' : 'text-ink'}`}>
                <Icon className="size-4" aria-hidden /> {label}
              </span>
              <span className="mt-1 block text-xs text-dim">{hint}</span>
            </button>
          );
        })}
      </div>

      {current === 'targeted' && (
        <div className="space-y-4 rounded-2xl border-[1.5px] border-line/50 bg-night/40 p-4">
          <p className="text-xs text-dim">Everything you pick must match: “Volunteers” + “Entrance” = volunteers of the Entrance team.</p>
          <Group label="Roles">
            {ROLES.map((r: Role) => (
              <Chip key={r} selected={!!value.roles?.includes(r)} onClick={() => onChange({ ...value, roles: toggle(value.roles, r) })}>
                {ROLE_LABEL[r]}
              </Chip>
            ))}
          </Group>
          <Group label="Teams">
            {teams.map((t) => (
              <Chip key={t.id} color={t.color} selected={!!value.team_ids?.includes(t.id)} onClick={() => onChange({ ...value, team_ids: toggle(value.team_ids, t.id) })}>
                {t.name}
              </Chip>
            ))}
          </Group>
          <Group label="Zones (crew posted there)">
            {zones.map((z) => (
              <Chip key={z.id} color={z.color} selected={selectedZones.has(z.id)} onClick={() => onChange({ ...value, zone_ids: toggle(value.zone_ids, z.id) })}>
                {z.name}
              </Chip>
            ))}
          </Group>
          <VenueCanvas
            zones={zones}
            onZoneClick={(z) => onChange({ ...value, zone_ids: toggle(value.zone_ids, z.id) })}
            zoneStyle={(z) =>
              selectedZones.has(z.id)
                ? { fill: '#39FF14', opacity: 0.4, stroke: '#39FF14' }
                : { fill: z.color, opacity: 0.08, dashed: true }
            }
            className="max-w-xl"
          />
        </div>
      )}
    </div>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-xs font-bold tracking-wider text-muted uppercase">{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

