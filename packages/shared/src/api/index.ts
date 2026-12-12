import type { SupabaseClient } from '@supabase/supabase-js';
import { mockStore } from '../mocks/store';
import { mockActivations, realActivations, type ActivationsApi } from './activations';
import { mockAdmin, realAdmin, type AdminApi } from './admin';
import { mockAi, type AiApi } from './ai';
import { mockAlerts, realAlerts, type AlertsApi } from './alerts';
import { mockAuth, realAuth, type AuthApi } from './auth';
import { mockCleanup, realCleanup, type CleanupApi } from './cleanup';
import { mockCrew, realCrew, type CrewApi } from './crew';
import { mockEvents, realEvents, type EventsApi } from './events';
import { mockExits, realExits, type ExitsApi } from './exits';
import { notImplemented } from './helpers';
import { mockIncidents, realIncidents, type IncidentsApi } from './incidents';
import { mockInfo, realInfo, type InfoApi } from './info';
import { mockLineup, realLineup, type LineupApi } from './lineup';
import { mockMap, realMap, type MapApi } from './map';
import { mockOffers, realOffers, type OffersApi } from './offers';
import { mockRecap, realRecap, type RecapApi } from './recap';
import { mockTransport, realTransport, type TransportApi } from './transport';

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
  offers: OffersApi;
  recap: RecapApi;
  info: InfoApi;
  admin: AdminApi;
  ai: AiApi;
  transport: TransportApi;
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
      offers: mockOffers(store),
      recap: mockRecap(store),
      info: mockInfo(store),
      admin: mockAdmin(store),
      ai: mockAi(store),
      transport: mockTransport(store),
    };
  }
  const { client } = options;
  // Namespaces marked notImplemented get their Supabase version once the tables exist.
  return {
    auth: realAuth(client),
    events: realEvents(client),
    map: realMap(client),
    crew: realCrew(client),
    incidents: realIncidents(client),
    alerts: realAlerts(client),
    exits: realExits(client),
    cleanup: realCleanup(client),
    lineup: realLineup(client),
    activations: realActivations(client),
    offers: realOffers(client),
    recap: realRecap(client),
    info: realInfo(client),
    admin: realAdmin(client),
    ai: notImplemented<AiApi>('ai'),
    transport: realTransport(client),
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
export type { OffersApi } from './offers';
export type { RecapApi } from './recap';
export type { TransportApi } from './transport';
export { RedirectApiError, isRedirectApiError, type RedirectApiErrorCode } from './errors';
