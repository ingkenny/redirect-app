import type { CleanupKind } from '@redirect/shared';

// React Query keys. Everything in the dashboard starts with 'admin' (team convention).
export const keys = {
  event: (slug: string) => ['admin', 'event', slug] as const,
  membership: (eventId: string) => ['admin', 'membership', eventId] as const,
  venueUrl: (eventId: string) => ['admin', 'venueUrl', eventId] as const,
  overview: (eventId: string) => ['admin', 'overview', eventId] as const,
  pois: (eventId: string) => ['admin', 'pois', eventId] as const,
  zones: (eventId: string) => ['admin', 'zones', eventId] as const,
  zoneCrowd: (eventId: string) => ['admin', 'zoneCrowd', eventId] as const,
  shuttleLines: (eventId: string) => ['admin', 'shuttleLines', eventId] as const,
  departures: (eventId: string) => ['admin', 'departures', eventId] as const,
  exits: (eventId: string) => ['admin', 'exits', eventId] as const,
  incidents: (eventId: string) => ['admin', 'incidents', eventId] as const,
  alerts: (eventId: string) => ['admin', 'alerts', eventId] as const,
  members: (eventId: string) => ['admin', 'members', eventId] as const,
  teams: (eventId: string) => ['admin', 'teams', eventId] as const,
  invites: (eventId: string) => ['admin', 'invites', eventId] as const,
  shifts: (eventId: string) => ['admin', 'shifts', eventId] as const,
  assignments: (eventId: string) => ['admin', 'assignments', eventId] as const,
  tasks: (eventId: string) => ['admin', 'tasks', eventId] as const,
  artists: (eventId: string) => ['admin', 'artists', eventId] as const,
  performances: (eventId: string) => ['admin', 'performances', eventId] as const,
  activations: (eventId: string) => ['admin', 'activations', eventId] as const,
  infoPages: (eventId: string) => ['admin', 'infoPages', eventId] as const,
  contacts: (eventId: string) => ['admin', 'contacts', eventId] as const,
  // Setup and cleanup zones; leave kind out to match both (invalidation).
  cleanup: (eventId: string, kind?: CleanupKind) => (kind ? (['admin', 'cleanup', eventId, kind] as const) : (['admin', 'cleanup', eventId] as const)),
  cleanupZones: (eventId: string, kind?: CleanupKind) =>
    kind ? (['admin', 'cleanupZones', eventId, kind] as const) : (['admin', 'cleanupZones', eventId] as const),
  recaps: (eventId: string) => ['admin', 'recaps', eventId] as const,
  moments: (eventId: string, day: string) => ['admin', 'moments', eventId, day] as const,
  // Lead and staff views (their own shift and tasks, their team).
  myShift: (eventId: string) => ['admin', 'myShift', eventId] as const,
  myTasks: (eventId: string) => ['admin', 'myTasks', eventId] as const,
  teamTasks: (teamId: string) => ['admin', 'teamTasks', teamId] as const,
  teamStatus: (teamId: string) => ['admin', 'teamStatus', teamId] as const,
  crewInfo: (eventId: string) => ['admin', 'crewInfo', eventId] as const,
  // Seller views (their stands, offers and coupon stats).
  sellerStands: (eventId: string) => ['admin', 'sellerStands', eventId] as const,
  myOffers: (eventId: string) => ['admin', 'myOffers', eventId] as const,
  offerStats: (eventId: string) => ['admin', 'offerStats', eventId] as const,
};
