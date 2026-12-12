// Every crew query key starts with 'crew' (persisted for offline use).
export const crewKeys = {
  shift: (eventId: string) => ['crew', 'shift', eventId] as const,
  tasks: (eventId: string) => ['crew', 'tasks', eventId] as const,
  pois: (eventId: string) => ['crew', 'pois', eventId] as const,
  zones: (eventId: string) => ['crew', 'zones', eventId] as const,
  alerts: (eventId: string) => ['crew', 'alerts', eventId] as const,
  infoPages: (eventId: string) => ['crew', 'info-pages', eventId] as const,
  contacts: (eventId: string) => ['crew', 'contacts', eventId] as const,
  team: (teamId: string) => ['crew', 'team', teamId] as const,
  exits: (eventId: string) => ['crew', 'exits', eventId] as const,
  cleanup: (eventId: string) => ['crew', 'cleanup', eventId] as const,
  cleanupProgress: (eventId: string) => ['crew', 'cleanup-progress', eventId] as const,
  recap: (eventId: string) => ['crew', 'recap', eventId] as const,
  briefing: (shiftId: string) => ['crew', 'briefing', shiftId] as const,
};
