import type { SupabaseClient } from '@supabase/supabase-js';
import type { Artist, Favorite, Performance, Unsubscribe } from '../types/domain';
import type { PerformanceStatus } from '../types/enums';
import { delay, emit, listen, mockStore, type MockStore } from '../mocks/store';
import { performanceStatusInputSchema, type PerformanceStatusInput } from '../schemas/admin';
import { dayKey, isNow, withDelay } from '../utils/time';
import { RedirectApiError, toApiError } from './errors';
import { channelName, findOrThrow, parseInput, requireMockRole, requireMockUser, requireUserId, requireWritten } from './helpers';

export interface LineupApi {
  listArtists(eventId: string): Promise<Artist[]>;
  /** Sorted by start time. `day` is 'YYYY-MM-DD' (see dayKey). */
  listPerformances(eventId: string, options?: { day?: string }): Promise<Performance[]>;
  /** The signed-in user's favorites (fans and crew). */
  listFavorites(eventId: string): Promise<Favorite[]>;
  /** Returns the new state: true = now a favorite. */
  toggleFavorite(performanceId: string): Promise<boolean>;
  /** Organizer: live, delayed (with delay_min), done... Fans see it live. */
  updatePerformanceStatus(performanceId: string, input: PerformanceStatusInput): Promise<Performance>;
  /** Performance changes (delays, live), live. */
  subscribeToPerformances(eventId: string, callback: (performance: Performance) => void): Unsubscribe;
}

/** In mock mode the clock drives the status, unless someone set it by hand. */
function clockStatus(p: Performance, now: number): PerformanceStatus {
  const shifted = withDelay(p);
  if (new Date(shifted.ends_at).getTime() <= now) return 'done';
  if (isNow(shifted, now)) return 'live';
  return p.delay_min > 0 ? 'delayed' : 'scheduled';
}

/**
 * Real backend: the stored status is what the organizer set, the clock fills in the rest,
 * so the line-up stays right even if nobody touches it. 'done' always wins; a set is never
 * 'live' after its (delayed) end; 'live' set by hand stays live until then.
 */
function displayStatus(p: Performance, now: number): PerformanceStatus {
  if (p.status === 'done') return 'done';
  const shifted = withDelay(p);
  if (new Date(shifted.ends_at).getTime() <= now) return 'done';
  if (p.status === 'live' || isNow(shifted, now)) return 'live';
  return p.delay_min > 0 ? 'delayed' : 'scheduled';
}

const ARTIST_COLUMNS = 'id, event_id, name, genre, image_url, bio, spotify_url, youtube_url';
const PERFORMANCE_COLUMNS = 'id, event_id, artist_id, stage_poi_id, starts_at, ends_at, status, delay_min';

export function realLineup(client: SupabaseClient): LineupApi {
  const shown = (p: Performance): Performance => ({ ...p, status: displayStatus(p, Date.now()) });

  return {
    async listArtists(eventId) {
      const { data, error } = await client.from('artists').select(ARTIST_COLUMNS).eq('event_id', eventId).order('name');
      if (error) throw toApiError(error, 'Could not load the artists');
      return (data ?? []) as Artist[];
    },

    // `day` is the device's local day (dayKey), so it is filtered here, not in SQL.
    async listPerformances(eventId, options) {
      const { data, error } = await client
        .from('performances')
        .select(PERFORMANCE_COLUMNS)
        .eq('event_id', eventId)
        .order('starts_at');
      if (error) throw toApiError(error, 'Could not load the line-up');
      return ((data ?? []) as Performance[])
        .filter((p) => !options?.day || dayKey(p.starts_at) === options.day)
        .map(shown);
    },

    async listFavorites(eventId) {
      const userId = await requireUserId(client);
      const { data, error } = await client
        .from('favorites')
        .select('user_id, performance_id, performance:performances!inner(event_id)')
        .eq('user_id', userId)
        .eq('performance.event_id', eventId);
      if (error) throw toApiError(error, 'Could not load your favorites');
      return (data ?? []).map((f) => ({ user_id: f.user_id as string, performance_id: f.performance_id as string }));
    },

    async toggleFavorite(performanceId) {
      const userId = await requireUserId(client);
      const { data: removed, error } = await client
        .from('favorites')
        .delete()
        .eq('user_id', userId)
        .eq('performance_id', performanceId)
        .select('performance_id');
      if (error) throw toApiError(error, 'Could not update your favorites');
      if (removed?.length) return false;
      const { error: insertError } = await client
        .from('favorites')
        .insert({ user_id: userId, performance_id: performanceId });
      if (insertError?.code === '23503') throw new RedirectApiError('Performance not found.', 'not_found', insertError);
      if (insertError) throw toApiError(insertError, 'Could not update your favorites');
      return true;
    },

    async updatePerformanceStatus(performanceId, input) {
      const data = parseInput(performanceStatusInputSchema, input);
      // Same rule as the mock: 'delayed' without delay_min keeps the current delay; other statuses clear it.
      const delay_min = data.delay_min ?? (data.status === 'delayed' ? undefined : 0);
      const { data: rows, error } = await client
        .from('performances')
        .update(delay_min === undefined ? { status: data.status } : { status: data.status, delay_min })
        .eq('id', performanceId)
        .select(PERFORMANCE_COLUMNS);
      if (error) throw toApiError(error, 'Could not update the performance');
      return shown(requireWritten(rows as Performance[] | null, 'Performance'));
    },

    subscribeToPerformances(eventId, callback) {
      const channel = client
        .channel(channelName(`performances:${eventId}`))
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'performances', filter: `event_id=eq.${eventId}` },
          (payload) => callback(shown(payload.new as Performance)),
        )
        .subscribe();
      return () => {
        void client.removeChannel(channel);
      };
    },
  };
}

export function mockLineup(store: MockStore = mockStore): LineupApi {
  function withClock(p: Performance): Performance {
    return store.manualPerformanceIds.has(p.id) ? p : { ...p, status: clockStatus(p, Date.now()) };
  }

  return {
    async listArtists(eventId) {
      await delay();
      return store.artists.filter((a) => a.event_id === eventId).sort((a, b) => a.name.localeCompare(b.name));
    },

    async listPerformances(eventId, options) {
      await delay();
      return store.performances
        .filter((p) => p.event_id === eventId && (!options?.day || dayKey(p.starts_at) === options.day))
        .map(withClock)
        .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    },

    async listFavorites(eventId) {
      await delay();
      const user = requireMockUser(store);
      const ids = new Set(store.performances.filter((p) => p.event_id === eventId).map((p) => p.id));
      return store.favorites.filter((f) => f.user_id === user.id && ids.has(f.performance_id));
    },

    async toggleFavorite(performanceId) {
      await delay();
      const user = requireMockUser(store);
      findOrThrow(store.performances, (p) => p.id === performanceId, 'Performance');
      const isFavorite = store.favorites.some((f) => f.user_id === user.id && f.performance_id === performanceId);
      store.favorites = isFavorite
        ? store.favorites.filter((f) => !(f.user_id === user.id && f.performance_id === performanceId))
        : [...store.favorites, { user_id: user.id, performance_id: performanceId }];
      return !isFavorite;
    },

    async updatePerformanceStatus(performanceId, input) {
      await delay();
      requireMockRole(store, ['organizer']);
      const data = parseInput(performanceStatusInputSchema, input);
      const performance = findOrThrow(store.performances, (p) => p.id === performanceId, 'Performance');
      const updated: Performance = {
        ...performance,
        status: data.status,
        delay_min: data.delay_min ?? (data.status === 'delayed' ? performance.delay_min : 0),
      };
      store.performances = store.performances.map((p) => (p.id === performanceId ? updated : p));
      store.manualPerformanceIds.add(performanceId);
      emit(store, 'performances', updated);
      return updated;
    },

    subscribeToPerformances(eventId, callback) {
      return listen(store, 'performances', (p) => {
        if (p.event_id === eventId) callback(p);
      });
    },
  };
}
