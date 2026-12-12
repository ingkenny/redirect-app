import type { Alert, Membership } from '../types/domain';

/**
 * Does this alert target this person?
 * - Public alerts reach everyone, festival-goers included.
 * - Festival-goers (membership = null) only get public alerts.
 * - Organizers see every alert of their event.
 * - Otherwise every audience field that is set must match (roles AND teams AND zones).
 *   `zoneId` is the zone of the person's current post; zone-targeted alerts need it.
 */
export function matchesAudience(
  alert: Pick<Alert, 'audience' | 'event_id'>,
  membership: Membership | null,
  zoneId?: string | null,
): boolean {
  const { roles, team_ids, zone_ids, is_public } = alert.audience;
  if (is_public) return true;
  if (!membership || membership.event_id !== alert.event_id) return false;
  if (membership.role === 'organizer') return true;
  if (roles?.length && !roles.includes(membership.role)) return false;
  if (team_ids?.length && (!membership.team_id || !team_ids.includes(membership.team_id))) return false;
  if (zone_ids?.length && (!zoneId || !zone_ids.includes(zoneId))) return false;
  return true;
}
