import type { ChecklistItem, CleanupStatus, CrewMember, Zone } from '@redirect/shared';

export const CLEANUP_LABEL: Record<CleanupStatus, string> = {
  todo: 'To do',
  in_progress: 'In progress',
  done: 'Done',
  verified: 'Verified',
};

/** Roles that can be sent to clean a zone (organizers run the dashboard). */
export function cleanupCrew(members: CrewMember[]): CrewMember[] {
  return members.filter((m) => m.membership.role !== 'organizer');
}

export const DEFAULT_CHECKLIST = ['Pick up litter', 'Empty and bag the bins', 'Collect cups and bottles', 'Hand lost items to Info'];

export function newChecklistId(): string {
  return `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function defaultChecklist(): ChecklistItem[] {
  return DEFAULT_CHECKLIST.map((label) => ({ id: newChecklistId(), label }));
}

/**
 * Volunteers suggested for a zone without AI: the cleanup crew (volunteers + staff)
 * shared out by the zone's area_weight among every zone being cleaned. At least 1.
 */
export function suggestVolunteers(zone: Zone | undefined, allZones: (Zone | undefined)[], members: CrewMember[]): number {
  const pool = members.filter((m) => m.membership.role === 'volunteer' || m.membership.role === 'staff').length;
  const total = allZones.reduce((s, z) => s + (z?.area_weight ?? 1), 0);
  if (!zone || !total || !pool) return 1;
  return Math.max(1, Math.round((zone.area_weight / total) * pool));
}
