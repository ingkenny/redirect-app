import type { AlertAudience, CrewMember, Role, Team, Zone } from '@redirect/shared';

export const ROLE_LABEL: Record<Role, string> = {
  organizer: 'Organizers',
  lead: 'Team leads',
  staff: 'Staff',
  volunteer: 'Volunteers',
  seller: 'Sellers',
};

/** "Public", "Whole crew" or "Team leads · Entrance · Main Field". */
export function audienceSummary(a: AlertAudience, teams: Map<string, Team>, zones: Map<string, Zone>): string {
  if (a.is_public) return 'Public · everyone';
  const parts = [
    ...(a.roles ?? []).map((r) => ROLE_LABEL[r]),
    ...(a.team_ids ?? []).map((id) => teams.get(id)?.name ?? 'Team'),
    ...(a.zone_ids ?? []).map((id) => zones.get(id)?.name ?? 'Zone'),
  ];
  return parts.length ? parts.join(' · ') : 'Whole crew';
}

/** Crew members an audience reaches, ignoring zones (those depend on where people are posted). */
export function crewReach(a: AlertAudience, members: CrewMember[]): number {
  if (a.is_public) return members.length;
  return members.filter(({ membership: m }) => {
    if (a.roles?.length && !a.roles.includes(m.role)) return false;
    if (a.team_ids?.length && (!m.team_id || !a.team_ids.includes(m.team_id))) return false;
    return true;
  }).length;
}

/** Drops empty arrays so the stored audience stays minimal. */
export function cleanAudience(a: AlertAudience): AlertAudience {
  if (a.is_public) return { is_public: true };
  const out: AlertAudience = {};
  if (a.roles?.length) out.roles = a.roles;
  if (a.team_ids?.length) out.team_ids = a.team_ids;
  if (a.zone_ids?.length) out.zone_ids = a.zone_ids;
  return out;
}

/** Singular role names, e.g. on a person or an invite code. */
export const ROLE_NAME: Record<Role, string> = {
  organizer: 'Organizer',
  lead: 'Team lead',
  staff: 'Staff',
  volunteer: 'Volunteer',
  seller: 'Seller',
};
