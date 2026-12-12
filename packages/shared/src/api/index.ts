import type { SupabaseClient } from '@supabase/supabase-js';
import { mockStore } from '../mocks/store';
import { mockAuth, realAuth, type AuthApi } from './auth';
import { mockEvents, realEvents, type EventsApi } from './events';

export type CreateRedirectApiOptions = { client: SupabaseClient } | { mock: true };

/**
 * The whole contract between the apps and the backend.
 * New namespaces (map, crew, incidents, alerts, exits, cleanup, lineup,
 * activations, recap, info, admin, ai) are added here as they land; see docs/CONTRACT.md.
 */
export interface RedirectApi {
  auth: AuthApi;
  events: EventsApi;
}

export function createRedirectApi(options: CreateRedirectApiOptions): RedirectApi {
  if ('mock' in options) {
    return {
      auth: mockAuth(mockStore),
      events: mockEvents(mockStore),
    };
  }
  const { client } = options;
  return {
    auth: realAuth(client),
    events: realEvents(client),
  };
}

export type { AuthApi } from './auth';
export type { EventsApi } from './events';
export { RedirectApiError, isRedirectApiError, type RedirectApiErrorCode } from './errors';
