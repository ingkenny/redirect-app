'use client';
// Shared read queries, so every page uses the same keys and caches.
import { useQuery } from '@tanstack/react-query';
import type { CleanupKind } from '@redirect/shared';
import { api, USE_MOCKS } from './api';
import { useEvent } from './event-context';
import { keys } from './keys';

/** Local copy of the shared venue plan, used in mock mode or until Robert uploads venue.png. */
export const LOCAL_VENUE_MAP = '/venue-map.svg';

export function useVenueMapUrl() {
  const { event } = useEvent();
  return useQuery({
    queryKey: keys.venueUrl(event.id),
    queryFn: async () => (USE_MOCKS ? LOCAL_VENUE_MAP : ((await api.events.getVenueMapUrl(event)) ?? LOCAL_VENUE_MAP)),
    staleTime: Infinity,
  });
}

export function usePois() {
  const { event } = useEvent();
  return useQuery({ queryKey: keys.pois(event.id), queryFn: () => api.map.listPois(event.id) });
}

export function useZones() {
  const { event } = useEvent();
  return useQuery({ queryKey: keys.zones(event.id), queryFn: () => api.map.listZones(event.id) });
}

export function useZoneCrowd() {
  const { event } = useEvent();
  return useQuery({ queryKey: keys.zoneCrowd(event.id), queryFn: () => api.map.listZoneCrowd(event.id) });
}

export function useTeams() {
  const { event } = useEvent();
  return useQuery({ queryKey: keys.teams(event.id), queryFn: () => api.admin.teams.list(event.id) });
}

export function useMembers() {
  const { event } = useEvent();
  return useQuery({ queryKey: keys.members(event.id), queryFn: () => api.admin.listMembers(event.id) });
}

export function useShifts() {
  const { event } = useEvent();
  return useQuery({ queryKey: keys.shifts(event.id), queryFn: () => api.admin.shifts.list(event.id) });
}

export function useAssignments() {
  const { event } = useEvent();
  return useQuery({ queryKey: keys.assignments(event.id), queryFn: () => api.admin.assignments.list(event.id) });
}

export function useIncidents() {
  const { event } = useEvent();
  return useQuery({ queryKey: keys.incidents(event.id), queryFn: () => api.incidents.listIncidents(event.id) });
}

export function useExits() {
  const { event } = useEvent();
  return useQuery({ queryKey: keys.exits(event.id), queryFn: () => api.exits.listExits(event.id) });
}

export function useArtists() {
  const { event } = useEvent();
  return useQuery({ queryKey: keys.artists(event.id), queryFn: () => api.lineup.listArtists(event.id) });
}

export function usePerformances() {
  const { event } = useEvent();
  return useQuery({ queryKey: keys.performances(event.id), queryFn: () => api.lineup.listPerformances(event.id) });
}

export function useCleanupProgress(kind: CleanupKind = 'cleanup') {
  const { event } = useEvent();
  return useQuery({ queryKey: keys.cleanup(event.id, kind), queryFn: () => api.cleanup.listCleanupProgress(event.id, kind) });
}

/** id -> item lookup, memo-free (lists here are small). */
export function byId<T extends { id: string }>(items: T[] | undefined): Map<string, T> {
  return new Map((items ?? []).map((i) => [i.id, i]));
}

export function useActivations() {
  const { event } = useEvent();
  return useQuery({ queryKey: keys.activations(event.id), queryFn: () => api.activations.listActivations(event.id) });
}

export function useShuttleLines() {
  const { event } = useEvent();
  return useQuery({ queryKey: keys.shuttleLines(event.id), queryFn: () => api.transport.listLines(event.id) });
}

export function useDepartures() {
  const { event } = useEvent();
  return useQuery({ queryKey: keys.departures(event.id), queryFn: () => api.transport.listDepartures(event.id) });
}

const TASKS_POLL_MS = 5_000;

export function useTasks() {
  const { event } = useEvent();
  // No realtime channel for tasks in the contract yet: poll so status changes made on phones
  // show up without a refresh (only while the tab is visible; React Query pauses in the background).
  return useQuery({
    queryKey: keys.tasks(event.id),
    queryFn: () => api.admin.tasks.list(event.id),
    refetchInterval: TASKS_POLL_MS,
    refetchOnWindowFocus: true,
  });
}

export function useInvites() {
  const { event } = useEvent();
  return useQuery({ queryKey: keys.invites(event.id), queryFn: () => api.admin.inviteCodes.list(event.id) });
}

export function useInfoPages() {
  const { event } = useEvent();
  return useQuery({ queryKey: keys.infoPages(event.id), queryFn: () => api.admin.infoPages.list(event.id) });
}

export function useContacts() {
  const { event } = useEvent();
  return useQuery({ queryKey: keys.contacts(event.id), queryFn: () => api.admin.contacts.list(event.id) });
}
