// Reads EXPO_PUBLIC_* variables once. Expo inlines them at build time,
// so they must be accessed as literal `process.env.EXPO_PUBLIC_X` expressions.

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
const mocksFlag = process.env.EXPO_PUBLIC_USE_MOCKS;
const eventSlug = process.env.EXPO_PUBLIC_EVENT_SLUG ?? '';

const hasSupabaseConfig = supabaseUrl.length > 0 && supabaseAnonKey.length > 0;

export const env = {
  supabaseUrl,
  supabaseAnonKey,
  /** Empty means: use the demo event (DEMO_EVENT_SLUG). */
  eventSlug,
  /** Mock mode unless explicitly disabled AND Supabase is configured. */
  useMocks: mocksFlag !== 'false' || !hasSupabaseConfig,
} as const;
