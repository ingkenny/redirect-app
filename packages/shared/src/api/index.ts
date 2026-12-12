import type { SupabaseClient } from '@supabase/supabase-js';
import { mockStore } from '../mocks/store';
import { mockActivations, type ActivationsApi } from './activations';
import { mockAdmin, type AdminApi } from './admin';
import { mockAi, type AiApi } from './ai';
import { mockAlerts, type AlertsApi } from './alerts';
import { mockAuth, realAuth, type AuthApi } from './auth';
import { mockCleanup, type CleanupApi } from './cleanup';
import { mockCrew, type CrewApi } from './crew';
import { mockEvents, realEvents, type EventsApi } from './events';
import { mockExits, type ExitsApi } from './exits';
import { notImplemented } from './helpers';
import { mockIncidents, type IncidentsApi } from './incidents';
import { mockInfo, type InfoApi } from './info';
import { mockLineup, type LineupApi } from './lineup';
import { mockMap, type MapApi } from './map';
import { mockRecap, type RecapApi } from './recap';

export type CreateRedirectApiOptions = { client: SupabaseClient } | { mock: true };

/** The whole contract between the apps and the backend. See docs/CONTRACT.md. */
export interface RedirectApi {
  auth: AuthApi;
  events: EventsApi;
  map: MapApi;
  crew: CrewApi;
  incidents: IncidentsApi;
  alerts: AlertsApi;
  exits: ExitsApi;
  cleanup: CleanupApi;
  lineup: LineupApi;
  activations: ActivationsApi;
  recap: RecapApi;
  info: InfoApi;
  admin: AdminApi;
  ai: AiApi;
}

export function createRedirectApi(options: CreateRedirectApiOptions): RedirectApi {
  if ('mock' in options) {
    const store = mockStore;
    return {
      auth: mockAuth(store),
      events: mockEvents(store),
      map: mockMap(store),
      crew: mockCrew(store),
      incidents: mockIncidents(store),
      alerts: mockAlerts(store),
      exits: mockExits(store),
      cleanup: mockCleanup(store),
      lineup: mockLineup(store),
      activations: mockActivations(store),
      recap: mockRecap(store),
      info: mockInfo(store),
      admin: mockAdmin(store),
      ai: mockAi(store),
    };
  }
  const { client } = options;
  // Namespaces marked notImplemented get their Supabase version once the tables exist.
  return {
    auth: realAuth(client),
    events: realEvents(client),
    map: notImplemented<MapApi>('map'),
    crew: notImplemented<CrewApi>('crew'),
    incidents: notImplemented<IncidentsApi>('incidents'),
    alerts: notImplemented<AlertsApi>('alerts'),
    exits: notImplemented<ExitsApi>('exits'),
    cleanup: notImplemented<CleanupApi>('cleanup'),
    lineup: notImplemented<LineupApi>('lineup'),
    activations: notImplemented<ActivationsApi>('activations'),
    recap: notImplemented<RecapApi>('recap'),
    info: notImplemented<InfoApi>('info'),
    admin: notImplemented<AdminApi>('admin'),
    ai: notImplemented<AiApi>('ai'),
  };
}

export type { ActivationsApi } from './activations';
export type { AdminApi, CrudApi } from './admin';
export type { AiApi } from './ai';
export type { AlertsApi } from './alerts';
export type { AuthApi } from './auth';
export type { CleanupApi } from './cleanup';
export type { CrewApi } from './crew';
export type { EventsApi } from './events';
export type { ExitsApi } from './exits';
export type { IncidentsApi } from './incidents';
export type { InfoApi } from './info';
export type { LineupApi } from './lineup';
export type { MapApi } from './map';
export type { RecapApi } from './recap';
export { RedirectApiError, isRedirectApiError, type RedirectApiErrorCode } from './errors';
