// The ONLY place in the app that imports supabase-js.
// Everything else goes through `api` from ./api.ts.
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { env } from './env';
import { rnUploadFetch } from './rn-upload-fetch';

function createSupabaseClient(): SupabaseClient | null {
  if (env.useMocks) return null;

  const client = createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
    // Photo uploads from the image picker: see rn-upload-fetch.ts (remove once shared sends ArrayBuffers).
    global: { fetch: rnUploadFetch },
  });

  // Refresh tokens only while the app is in the foreground (Supabase RN recommendation).
  if (Platform.OS !== 'web') {
    AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        client.auth.startAutoRefresh();
      } else {
        client.auth.stopAutoRefresh();
      }
    });
  }

  return client;
}

/** `null` in mock mode. */
export const supabase = createSupabaseClient();
