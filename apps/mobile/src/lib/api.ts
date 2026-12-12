// The single data entry point of the app. Screens and hooks use `api`, never supabase-js.
import { createRedirectApi, DEMO_EVENT_SLUG, type RedirectApi } from '@redirect/shared';

import { env } from './env';
import { supabase } from './supabase';

export const api: RedirectApi = supabase
  ? createRedirectApi({ client: supabase })
  : createRedirectApi({ mock: true });

export const isMockMode = supabase === null;

/** Slug of the festival this build is for. */
export const EVENT_SLUG = env.eventSlug || DEMO_EVENT_SLUG;
