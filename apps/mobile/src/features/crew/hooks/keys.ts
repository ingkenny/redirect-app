// Every crew query key starts with 'crew' (persisted for offline use).
export const crewKeys = {
  shift: (eventId: string) => ['crew', 'shift', eventId] as const,
  tasks: (eventId: string) => ['crew', 'tasks', eventId] as const,
  pois: (eventId: string) => ['crew', 'pois', eventId] as const,
  zones: (eventId: string) => ['crew', 'zones', eventId] as const,
  alerts: (eventId: string) => ['crew', 'alerts', eventId] as const,
  briefing: (shiftId: string) => ['crew', 'briefing', shiftId] as const,
};
