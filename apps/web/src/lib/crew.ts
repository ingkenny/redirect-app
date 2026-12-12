'use client';
// Lead and staff side of the dashboard: their own shift and tasks, and (leads) their team.
import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Event, Role } from '@redirect/shared';
import { api } from './api';
import { useEvent } from './event-context';
import { keys } from './keys';

/** Roles that may open the web dashboard. Volunteers use the mobile app only. */
export const WEB_ROLES: Role[] = ['organizer', 'lead', 'staff', 'seller'];
export const isCrewRole = (role: Role | undefined) => role === 'lead' || role === 'staff';

/** Lead and staff pages live under /events/[slug]/crew. */
export const crewBase = (slug: string) => `/events/${slug}/crew`;
/** Seller pages live under /events/[slug]/seller. */
export const sellerBase = (slug: string) => `/events/${slug}/seller`;

/** Where each web role starts; every role stays under its own prefix. */
export function roleHome(role: Role, slug: string): string {
  if (role === 'seller') return sellerBase(slug);
  if (isCrewRole(role)) return crewBase(slug);
  return `/events/${slug}`;
}

const CREW_POLL_MS = 5_000;

export function useMyShift() {
  const { event } = useEvent();
  return useQuery({
    queryKey: keys.myShift(event.id),
    queryFn: () => api.crew.getMyCurrentShift(event.id),
    refetchInterval: 30_000,
  });
}

export function useMyTasks() {
  const { event } = useEvent();
  return useQuery({
    queryKey: keys.myTasks(event.id),
    queryFn: () => api.crew.listMyTasks(event.id),
    refetchInterval: CREW_POLL_MS,
    refetchOnWindowFocus: true,
  });
}

/** Leads only (own team). */
export function useTeamTasks(teamId: string | null, enabled = true) {
  return useQuery({
    queryKey: keys.teamTasks(teamId ?? ''),
    queryFn: () => api.crew.listTeamTasks(teamId!),
    enabled: enabled && !!teamId,
    refetchInterval: CREW_POLL_MS,
    refetchOnWindowFocus: true,
  });
}

/** Leads only (own team). */
export function useTeamStatus(teamId: string | null, enabled = true) {
  return useQuery({
    queryKey: keys.teamStatus(teamId ?? ''),
    queryFn: () => api.crew.listTeamStatus(teamId!),
    enabled: enabled && !!teamId,
    refetchInterval: 30_000,
  });
}

/** Incidents this member may see (RLS: leads their team's and their own, staff their own reports). */
export function useCrewIncidents() {
  const { event } = useEvent();
  return useQuery({
    queryKey: keys.incidents(event.id),
    queryFn: () => api.incidents.listIncidents(event.id),
    refetchInterval: 15_000,
  });
}

/** Check-ins, incidents, alerts, gates and crowd from any phone refresh the crew views at once. */
export function useCrewRealtime(event: Event | undefined) {
  const qc = useQueryClient();
  const eventId = event?.id;
  useEffect(() => {
    if (!eventId) return;
    const offCheckIns = api.crew.subscribeToCheckIns(eventId, () => {
      qc.invalidateQueries({ queryKey: keys.myShift(eventId) });
      qc.invalidateQueries({ queryKey: ['admin', 'teamStatus'] });
    });
    const offs = [
      api.incidents.subscribeToIncidents(eventId, () => qc.invalidateQueries({ queryKey: keys.incidents(eventId) })),
      api.alerts.subscribeToAlerts(eventId, () => qc.invalidateQueries({ queryKey: keys.alerts(eventId) })),
      api.exits.subscribeToExits(eventId, () => qc.invalidateQueries({ queryKey: keys.exits(eventId) })),
      api.map.subscribeToZoneCrowd(eventId, () => qc.invalidateQueries({ queryKey: keys.zoneCrowd(eventId) })),
    ];
    return () => {
      offCheckIns();
      offs.forEach((off) => off());
    };
  }, [eventId, qc]);
}

/** Alerts that target this member (their role, team or zone, or the whole crew), newest first. */
export function useCrewAlerts() {
  const { event } = useEvent();
  return useQuery({ queryKey: keys.alerts(event.id), queryFn: () => api.alerts.listAlerts(event.id), refetchInterval: 30_000 });
}

/** Crew info pages and contacts (rules, radio channels, who to call). */
export function useCrewInfo() {
  const { event } = useEvent();
  return useQuery({
    queryKey: keys.crewInfo(event.id),
    queryFn: async () => {
      const [pages, contacts] = await Promise.all([api.info.listInfoPages(event.id, 'crew'), api.info.listContacts(event.id, 'crew')]);
      return { pages, contacts };
    },
  });
}
