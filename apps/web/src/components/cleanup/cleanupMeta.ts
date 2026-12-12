import type { ChecklistItem, CleanupKind, CleanupStatus, CrewMember, Zone } from '@redirect/shared';

export const CLEANUP_LABEL: Record<CleanupStatus, string> = {
  todo: 'To do',
  in_progress: 'In progress',
  done: 'Done',
  verified: 'Verified',
};

/** Roles that can be sent to work a zone (organizers run the dashboard). */
export function cleanupCrew(members: CrewMember[]): CrewMember[] {
  return members.filter((m) => m.membership.role !== 'organizer');
}

/** Words and starting checklist for each kind of zone work. Setup and cleanup share every screen and rule. */
export const WORK_COPY: Record<
  CleanupKind,
  { noun: string; eyebrow: string; title: string; subtitle: string; zonesTitle: string; empty: string; emptyHint: string; done: string; checklist: string[] }
> = {
  setup: {
    noun: 'setup',
    eyebrow: 'Setup phase',
    title: 'Setup',
    subtitle: 'Send volunteers to build each zone before gates open. A zone turns green when its checklist is ticked and the “after” photo is in.',
    zonesTitle: 'Zones to set up',
    empty: 'No zones in the setup yet',
    emptyHint: 'Add the zones that need building, then assign volunteers to each one.',
    done: 'ready',
    checklist: ['Put up fences and barriers', 'Place bins and signs', 'Set up water and info points', 'Test lights and power'],
  },
  cleanup: {
    noun: 'cleanup',
    eyebrow: 'Cleanup phase',
    title: 'Cleanup',
    subtitle: 'Send volunteers to each zone. A zone turns green when its checklist is ticked and the “after” photo is in.',
    zonesTitle: 'Zones to clean',
    empty: 'No zones in the cleanup yet',
    emptyHint: 'Add the zones that need cleaning, then assign volunteers to each one.',
    done: 'clean',
    checklist: ['Pick up litter', 'Empty and bag the bins', 'Collect cups and bottles', 'Hand lost items to Info'],
  },
};

export function newChecklistId(): string {
  return `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function defaultChecklist(kind: CleanupKind = 'cleanup'): ChecklistItem[] {
  return WORK_COPY[kind].checklist.map((label) => ({ id: newChecklistId(), label }));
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
