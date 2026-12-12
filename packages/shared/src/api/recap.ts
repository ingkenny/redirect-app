import type { Moment, PublishedRecap, Recap, RecapStats, UploadFile } from '../types/domain';
import { newMockId } from '../mocks/ids';
import { delay, mockStore, nowIso, type MockStore } from '../mocks/store';
import {
  momentInputSchema,
  momentUpdateSchema,
  recapUpdateSchema,
  type MomentInput,
  type MomentUpdate,
  type RecapUpdate,
} from '../schemas/moment';
import { dayKey, withDelay } from '../utils/time';
import { RedirectApiError } from './errors';
import { findOrThrow, mockFileUrl, parseInput, requireMockRole, requireMockUser } from './helpers';

export interface RecapApi {
  /** Published recaps, newest day first (fan "Last night" list). */
  listPublishedRecaps(eventId: string): Promise<Recap[]>;
  /** A published recap with every slide resolved (photo, performance, artist, stage); null if not published. */
  getPublishedRecap(eventId: string, day: string): Promise<PublishedRecap | null>;
  /** The signed-in person's personal slide for that day. */
  getMyRecapStats(eventId: string, day: string): Promise<RecapStats>;
  /** Organizer: every recap, drafts included. */
  listRecaps(eventId: string): Promise<Recap[]>;
  /** Organizer: uploaded moments sorted by `sort`; `day` filters by taken_at. */
  listMoments(eventId: string, options?: { day?: string }): Promise<Moment[]>;
  uploadMoment(eventId: string, input: MomentInput, file: UploadFile): Promise<Moment>;
  updateMoment(momentId: string, patch: MomentUpdate): Promise<Moment>;
  deleteMoment(momentId: string): Promise<void>;
  /** Organizer: edit the AI draft (title, captions, slide order). */
  updateRecap(recapId: string, patch: RecapUpdate): Promise<Recap>;
  /** Organizer. Sends "Your About Last Night is ready" to every fan. */
  publishRecap(recapId: string): Promise<Recap>;
}

const HOUR = 60 * 60 * 1000;

export function mockRecap(store: MockStore = mockStore): RecapApi {
  function saveRecap(recap: Recap): Recap {
    store.recaps = store.recaps.map((r) => (r.id === recap.id ? recap : r));
    return recap;
  }

  return {
    async listPublishedRecaps(eventId) {
      await delay();
      return store.recaps
        .filter((r) => r.event_id === eventId && r.status === 'published')
        .sort((a, b) => b.day.localeCompare(a.day));
    },

    async getPublishedRecap(eventId, day) {
      await delay();
      const recap = store.recaps.find((r) => r.event_id === eventId && r.day === day && r.status === 'published');
      if (!recap) return null;
      const slides = recap.slides.flatMap((slide) => {
        const moment = store.moments.find((m) => m.id === slide.moment_id);
        if (!moment) return [];
        const performance = store.performances.find((p) => p.id === moment.performance_id) ?? null;
        return [
          {
            slide,
            moment,
            performance,
            artist: store.artists.find((a) => a.id === performance?.artist_id) ?? null,
            stage: store.pois.find((p) => p.id === performance?.stage_poi_id) ?? null,
          },
        ];
      });
      return { recap, slides };
    },

    async getMyRecapStats(eventId, day) {
      await delay();
      const user = requireMockUser(store);
      const now = Date.now();
      const dayPerformances = store.performances.filter((p) => p.event_id === eventId && dayKey(p.starts_at) === day);
      const favorites = dayPerformances.filter((p) =>
        store.favorites.some((f) => f.user_id === user.id && f.performance_id === p.id),
      );
      const seen = favorites.filter((p) => new Date(withDelay(p).starts_at).getTime() <= now);
      const stageCounts = new Map<string, number>();
      for (const p of seen.length ? seen : dayPerformances) {
        stageCounts.set(p.stage_poi_id, (stageCounts.get(p.stage_poi_id) ?? 0) + 1);
      }
      const topStage = [...stageCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
      const firstStart = Math.min(...dayPerformances.map((p) => new Date(p.starts_at).getTime()));
      const hours = Number.isFinite(firstStart) ? Math.max(0, (Math.min(now, firstStart + 8 * HOUR) - firstStart) / HOUR) : 0;
      return {
        favorites_seen: seen.length,
        favorites_total: favorites.length,
        hours_at_festival: Math.round(hours * 2) / 2,
        most_visited_stage: store.pois.find((p) => p.id === topStage)?.name ?? null,
      };
    },

    async listRecaps(eventId) {
      await delay();
      requireMockRole(store, ['organizer']);
      return store.recaps.filter((r) => r.event_id === eventId).sort((a, b) => b.day.localeCompare(a.day));
    },

    async listMoments(eventId, options) {
      await delay();
      requireMockRole(store, ['organizer']);
      return store.moments
        .filter((m) => m.event_id === eventId && (!options?.day || dayKey(m.taken_at) === options.day))
        .sort((a, b) => a.sort - b.sort);
    },

    async uploadMoment(eventId, input, file) {
      await delay();
      const me = requireMockRole(store, ['organizer']);
      const data = parseInput(momentInputSchema, input);
      const moment: Moment = {
        id: newMockId(),
        event_id: eventId,
        performance_id: data.performance_id ?? null,
        photo_path: `mock/${newMockId()}.jpg`,
        photo_url: mockFileUrl(file, 'Moment'),
        caption: data.caption ?? null,
        taken_at: data.taken_at,
        is_highlight: data.is_highlight,
        sort: data.sort,
        uploaded_by: me.user_id,
      };
      store.moments = [...store.moments, moment];
      return moment;
    },

    async updateMoment(momentId, patch) {
      await delay();
      requireMockRole(store, ['organizer']);
      const data = parseInput(momentUpdateSchema, patch);
      const moment = findOrThrow(store.moments, (m) => m.id === momentId, 'Moment');
      const updated: Moment = {
        ...moment,
        ...(data.performance_id !== undefined && { performance_id: data.performance_id }),
        ...(data.caption !== undefined && { caption: data.caption }),
        ...(data.taken_at !== undefined && { taken_at: data.taken_at }),
        ...(data.is_highlight !== undefined && { is_highlight: data.is_highlight }),
        ...(data.sort !== undefined && { sort: data.sort }),
      };
      store.moments = store.moments.map((m) => (m.id === momentId ? updated : m));
      return updated;
    },

    async deleteMoment(momentId) {
      await delay();
      requireMockRole(store, ['organizer']);
      store.moments = store.moments.filter((m) => m.id !== momentId);
      store.recaps = store.recaps.map((r) => ({ ...r, slides: r.slides.filter((s) => s.moment_id !== momentId) }));
    },

    async updateRecap(recapId, patch) {
      await delay();
      requireMockRole(store, ['organizer']);
      const data = parseInput(recapUpdateSchema, patch);
      const recap = findOrThrow(store.recaps, (r) => r.id === recapId, 'Recap');
      return saveRecap({ ...recap, ...(data.title && { title: data.title }), ...(data.slides && { slides: data.slides }) });
    },

    async publishRecap(recapId) {
      await delay();
      requireMockRole(store, ['organizer']);
      const recap = findOrThrow(store.recaps, (r) => r.id === recapId, 'Recap');
      if (!recap.slides.length) throw new RedirectApiError('Add at least one slide before publishing.', 'invalid_input');
      return saveRecap({ ...recap, status: 'published', published_at: nowIso() });
    },
  };
}
