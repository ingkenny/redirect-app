import { createRedirectApi } from '@redirect/shared';
import { USE_MOCKS } from './config';
import { supabase } from './supabase';

export { USE_MOCKS, DEFAULT_EVENT_SLUG } from './config';

/** The only way the dashboard talks to the backend (mock or Supabase). */
export const api = USE_MOCKS ? createRedirectApi({ mock: true }) : createRedirectApi({ client: supabase });
