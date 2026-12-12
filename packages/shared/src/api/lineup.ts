import type { Artist, Favorite, Performance, Unsubscribe } from '../types/domain';
import type { PerformanceStatus } from '../types/enums';
import { delay, emit, listen, mockStore, type MockStore } from '../mocks/store';
import { performanceStatusInputSchema, type PerformanceStatusInput } from '../schemas/admin';
import { dayKey, isNow, withDelay } from '../utils/time';
import { findOrThrow, parseInput, requireMockRole, requireMockUser } from './helpers';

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
