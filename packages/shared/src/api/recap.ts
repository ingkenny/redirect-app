import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  Artist,
  Moment,
  Performance,
  PublishedRecap,
  Recap,
  RecapSlide,
  RecapStats,
  UploadFile,
} from '../types/domain';
import { newMockId } from '../mocks/ids';
import { delay, mockStore, nowIso, type MockStore } from '../mocks/store';
import {
  momentInputSchema,
  momentUpdateSchema,
  recapDaySchema,
  recapUpdateSchema,
  type MomentInput,
  type MomentUpdate,
  type RecapUpdate,
} from '../schemas/moment';
import { dayKey, withDelay } from '../utils/time';
import { RedirectApiError, toApiError } from './errors';
import {
  findOrThrow,
  mockFileUrl,
  parseInput,
  requireMockRole,
  requireMockUser,
  requireUserId,
  requireWritten,
  uploadPhoto,
} from './helpers';
import { POI_COLUMNS, toPoi } from './map';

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
  /**
   * Organizer: empty draft for that day (`YYYY-MM-DD`), title "About Last Night".
   * Idempotent: if the event already has a recap for the day, returns it unchanged (draft or published).
   */
  createRecap(eventId: string, day: string): Promise<Recap>;
  /** Organizer: edit the draft (title, captions, slide order). */
  updateRecap(recapId: string, patch: RecapUpdate): Promise<Recap>;
  /** Organizer. Sends "Your About Last Night is ready" to every fan. */
  publishRecap(recapId: string): Promise<Recap>;
}

const HOUR = 60 * 60 * 1000;
const DEFAULT_RECAP_TITLE = 'About Last Night';

/** Same personal stats as the mock, from the day's performances and the user's favorites. */
function recapStats(
  dayPerformances: Performance[],
  favoriteIds: Set<string>,
  stageName: (poiId: string) => string | null,
  now: number,
): RecapStats {
  const favorites = dayPerformances.filter((p) => favoriteIds.has(p.id));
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
    most_visited_stage: topStage ? stageName(topStage) : null,
  };
}

const RECAP_COLUMNS = 'id, event_id, day, title, slides, status, published_at';
const MOMENT_COLUMNS = 'id, event_id, performance_id, photo_path, caption, taken_at, is_highlight, sort, uploaded_by';
const PERFORMANCE_COLUMNS = 'id, event_id, artist_id, stage_poi_id, starts_at, ends_at, status, delay_min';
const MOMENTS_BUCKET = 'moments';

export function realRecap(client: SupabaseClient): RecapApi {
  // The moments bucket is public; demo placeholders are already URLs.
  const withUrl = (row: Omit<Moment, 'photo_url'>): Moment => ({
    ...row,
    photo_url: /^https?:\/\//.test(row.photo_path)
      ? row.photo_path
      : client.storage.from(MOMENTS_BUCKET).getPublicUrl(row.photo_path).data.publicUrl,
  });

  async function requireOrganizer(eventId: string) {
    const { data, error } = await client.rpc('is_organizer', { p_event_id: eventId });
    if (error) throw toApiError(error, 'Could not check your role');
    if (data !== true) throw new RedirectApiError("You don't have access to this.", 'forbidden');
  }
  async function eventOf(table: 'moments' | 'recaps', id: string): Promise<string> {
    const { data, error } = await client.from(table).select('event_id').eq('id', id).maybeSingle();
    if (error) throw toApiError(error, 'Could not load the item');
    if (!data) throw new RedirectApiError(`${table === 'moments' ? 'Moment' : 'Recap'} not found.`, 'not_found');
    return data.event_id as string;
  }
  async function saveRecap(recapId: string, patch: Partial<Recap>): Promise<Recap> {
    const { data, error } = await client.from('recaps').update(patch).eq('id', recapId).select(RECAP_COLUMNS);
    if (error) throw toApiError(error, 'Could not save the recap');
    return requireWritten(data as Recap[] | null, 'Recap');
  }

  return {
    async listPublishedRecaps(eventId) {
      const { data, error } = await client
        .from('recaps')
        .select(RECAP_COLUMNS)
        .eq('event_id', eventId)
        .eq('status', 'published')
        .order('day', { ascending: false });
      if (error) throw toApiError(error, 'Could not load the recaps');
      return (data ?? []) as Recap[];
    },

    async getPublishedRecap(eventId, day) {
      const { data: recap, error } = await client
        .from('recaps')
        .select(RECAP_COLUMNS)
        .eq('event_id', eventId)
        .eq('day', day)
        .eq('status', 'published')
        .maybeSingle();
      if (error) throw toApiError(error, 'Could not load the recap');
      if (!recap) return null;
      const r = recap as Recap;
      const momentIds = r.slides.map((s) => s.moment_id);
      const { data: moments, error: mError } = momentIds.length
        ? await client.from('moments').select(MOMENT_COLUMNS).in('id', momentIds)
        : { data: [], error: null };
      if (mError) throw toApiError(mError, 'Could not load the recap photos');
      const perfIds = [...new Set((moments ?? []).flatMap((m) => (m.performance_id ? [m.performance_id as string] : [])))];
      const { data: perfs, error: pError } = perfIds.length
        ? await client.from('performances').select(PERFORMANCE_COLUMNS).in('id', perfIds)
        : { data: [], error: null };
      if (pError) throw toApiError(pError, 'Could not load the recap');
      const performances = (perfs ?? []) as Performance[];
      const [artists, stages] = await Promise.all([
        performances.length
          ? client.from('artists').select('id, event_id, name, genre, image_url, bio, spotify_url, youtube_url').in('id', performances.map((p) => p.artist_id))
          : Promise.resolve({ data: [], error: null }),
        performances.length
          ? client.from('pois').select(POI_COLUMNS).in('id', performances.map((p) => p.stage_poi_id))
          : Promise.resolve({ data: [], error: null }),
      ]);
      if (artists.error) throw toApiError(artists.error, 'Could not load the recap');
      if (stages.error) throw toApiError(stages.error, 'Could not load the recap');
      const slides = r.slides.flatMap((slide) => {
        const row = (moments ?? []).find((m) => m.id === slide.moment_id);
        if (!row) return [];
        const moment = withUrl(row as Omit<Moment, 'photo_url'>);
        const performance = performances.find((p) => p.id === moment.performance_id) ?? null;
        const stageRow = (stages.data ?? []).find((p) => p.id === performance?.stage_poi_id);
        return [
          {
            slide,
            moment,
            performance,
            artist: ((artists.data ?? []) as Artist[]).find((a) => a.id === performance?.artist_id) ?? null,
            stage: stageRow ? toPoi(stageRow) : null,
          },
        ];
      });
      return { recap: r, slides };
    },

    async getMyRecapStats(eventId, day) {
      const userId = await requireUserId(client);
      const [perfs, favs, stages] = await Promise.all([
        client.from('performances').select(PERFORMANCE_COLUMNS).eq('event_id', eventId),
        client.from('favorites').select('performance_id').eq('user_id', userId),
        client.from('pois').select('id, name').eq('event_id', eventId).eq('kind', 'stage'),
      ]);
      for (const r of [perfs, favs, stages]) if (r.error) throw toApiError(r.error, 'Could not load your stats');
      const dayPerformances = ((perfs.data ?? []) as Performance[]).filter((p) => dayKey(p.starts_at) === day);
      const favoriteIds = new Set((favs.data ?? []).map((f) => f.performance_id as string));
      const names = new Map((stages.data ?? []).map((s) => [s.id as string, s.name as string]));
      return recapStats(dayPerformances, favoriteIds, (id) => names.get(id) ?? null, Date.now());
    },

    async listRecaps(eventId) {
      await requireOrganizer(eventId);
      const { data, error } = await client
        .from('recaps')
        .select(RECAP_COLUMNS)
        .eq('event_id', eventId)
        .order('day', { ascending: false });
      if (error) throw toApiError(error, 'Could not load the recaps');
      return (data ?? []) as Recap[];
    },

    async listMoments(eventId, options) {
      await requireOrganizer(eventId);
      const { data, error } = await client.from('moments').select(MOMENT_COLUMNS).eq('event_id', eventId).order('sort').order('id');
      if (error) throw toApiError(error, 'Could not load the moments');
      return ((data ?? []) as Omit<Moment, 'photo_url'>[])
        .filter((m) => !options?.day || dayKey(m.taken_at) === options.day)
        .map(withUrl);
    },

    async uploadMoment(eventId, input, file) {
      const data = parseInput(momentInputSchema, input);
      await requireOrganizer(eventId);
      const userId = await requireUserId(client);
      const photo_path = await uploadPhoto(client, MOMENTS_BUCKET, eventId, file);
      const { data: rows, error } = await client
        .from('moments')
        .insert({
          event_id: eventId,
          performance_id: data.performance_id ?? null,
          photo_path,
          caption: data.caption ?? null,
          taken_at: data.taken_at,
          is_highlight: data.is_highlight,
          sort: data.sort,
          uploaded_by: userId,
        })
        .select(MOMENT_COLUMNS);
      if (error) {
        await client.storage.from(MOMENTS_BUCKET).remove([photo_path]);
        if (error.code === '23503') throw new RedirectApiError('Performance not found.', 'invalid_input', error);
        throw toApiError(error, 'Could not save the moment');
      }
      return withUrl(requireWritten(rows as Omit<Moment, 'photo_url'>[] | null, 'Moment'));
    },

    async updateMoment(momentId, patch) {
      const data = parseInput(momentUpdateSchema, patch);
      await requireOrganizer(await eventOf('moments', momentId));
      const changes = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
      const query = Object.keys(changes).length
        ? client.from('moments').update(changes).eq('id', momentId).select(MOMENT_COLUMNS)
        : client.from('moments').select(MOMENT_COLUMNS).eq('id', momentId);
      const { data: rows, error } = await query;
      if (error?.code === '23503') throw new RedirectApiError('Performance not found.', 'invalid_input', error);
      if (error) throw toApiError(error, 'Could not save the moment');
      return withUrl(requireWritten(rows as Omit<Moment, 'photo_url'>[] | null, 'Moment'));
    },

    // Like the mock: also drops the moment from every recap; the photo file is deleted too.
    async deleteMoment(momentId) {
      const { data: moment, error } = await client.from('moments').select('event_id, photo_path').eq('id', momentId).maybeSingle();
      if (error) throw toApiError(error, 'Could not load the moment');
      if (!moment) return;
      await requireOrganizer(moment.event_id as string);
      const { data: recaps, error: rError } = await client.from('recaps').select('id, slides').eq('event_id', moment.event_id);
      if (rError) throw toApiError(rError, 'Could not load the recaps');
      for (const r of (recaps ?? []) as Pick<Recap, 'id' | 'slides'>[]) {
        if (r.slides.some((s) => s.moment_id === momentId)) {
          await saveRecap(r.id, { slides: r.slides.filter((s) => s.moment_id !== momentId) });
        }
      }
      const { error: dError } = await client.from('moments').delete().eq('id', momentId);
      if (dError) throw toApiError(dError, 'Could not delete the moment');
      const path = moment.photo_path as string;
      if (!/^https?:\/\//.test(path)) await client.storage.from(MOMENTS_BUCKET).remove([path]);
    },

    async createRecap(eventId, day) {
      const d = parseInput(recapDaySchema, day);
      await requireOrganizer(eventId);
      // unique (event_id, day): a duplicate is skipped, then we read whichever row exists.
      const { error } = await client
        .from('recaps')
        .upsert({ event_id: eventId, day: d, title: DEFAULT_RECAP_TITLE }, { onConflict: 'event_id,day', ignoreDuplicates: true });
      if (error) throw toApiError(error, 'Could not create the recap');
      const { data: rows, error: rError } = await client.from('recaps').select(RECAP_COLUMNS).eq('event_id', eventId).eq('day', d);
      if (rError) throw toApiError(rError, 'Could not load the recap');
      return requireWritten(rows as Recap[] | null, 'Recap', 'not_found');
    },

    async updateRecap(recapId, patch) {
      const data = parseInput(recapUpdateSchema, patch);
      await requireOrganizer(await eventOf('recaps', recapId));
      const changes = { ...(data.title && { title: data.title }), ...(data.slides && { slides: data.slides }) };
      if (!Object.keys(changes).length) {
        const { data: rows, error } = await client.from('recaps').select(RECAP_COLUMNS).eq('id', recapId);
        if (error) throw toApiError(error, 'Could not load the recap');
        return requireWritten(rows as Recap[] | null, 'Recap', 'not_found');
      }
      return saveRecap(recapId, changes);
    },

    // Fans get "Your About Last Night is ready" once (send-push, fire-and-forget).
    async publishRecap(recapId) {
      await requireOrganizer(await eventOf('recaps', recapId));
      const { data: current, error } = await client.from('recaps').select('slides').eq('id', recapId).single();
      if (error) throw toApiError(error, 'Could not load the recap');
      if (!(current.slides as RecapSlide[]).length) {
        throw new RedirectApiError('Add at least one slide before publishing.', 'invalid_input');
      }
      const recap = await saveRecap(recapId, { status: 'published', published_at: new Date().toISOString() });
      void client.functions.invoke('send-push', { body: { recap_id: recap.id } }).catch(() => {});
      return recap;
    },
  };
}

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

    async createRecap(eventId, day) {
      await delay();
      requireMockRole(store, ['organizer']);
      const d = parseInput(recapDaySchema, day);
      const existing = store.recaps.find((r) => r.event_id === eventId && r.day === d);
      if (existing) return existing;
      const recap: Recap = { id: newMockId(), event_id: eventId, day: d, title: DEFAULT_RECAP_TITLE, slides: [], status: 'draft', published_at: null };
      store.recaps = [...store.recaps, recap];
      return recap;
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
