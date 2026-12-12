import type { z } from 'zod';
import type {
  AccountResult,
  Activation,
  Artist,
  CleanupAssignment,
  CleanupZone,
  Contact,
  CrewMember,
  Event,
  InfoPage,
  InviteCode,
  LiveOverview,
  Performance,
  Shift,
  ShiftAssignment,
  Task,
  Team,
} from '../types/domain';
import type { CleanupKind, EventPhase } from '../types/enums';
import { EVENT_PHASES } from '../types/enums';
import { allMockAccounts } from '../mocks/crew';
import { newMockId } from '../mocks/ids';
import { delay, emit, mockStore, type MockStore } from '../mocks/store';
import {
  activationInputSchema,
  createAccountsInputSchema,
  type AccountInput,
  artistInputSchema,
  contactInputSchema,
  infoPageInputSchema,
  inviteCodeInputSchema,
  performanceInputSchema,
  teamInputSchema,
  type ActivationInput,
  type ArtistInput,
  type ContactInput,
  type InfoPageInput,
  type InviteCodeInput,
  type PerformanceInput,
  type TeamInput,
} from '../schemas/admin';
import {
  cleanupAssignmentInputSchema,
  cleanupZoneInputSchema,
  type CleanupAssignmentInput,
  type CleanupZoneInput,
} from '../schemas/cleanup';
import { shiftAssignmentInputSchema, shiftInputSchema, type ShiftAssignmentInput, type ShiftInput } from '../schemas/shift';
import { taskInputSchema, type TaskInput } from '../schemas/task';
import { isNow } from '../utils/time';
import type { SupabaseClient } from '@supabase/supabase-js';
import { RedirectApiError, toApiError } from './errors';
import { parseInput, requireMockRole, requireWritten, signedUrls } from './helpers';

/** list / create-or-update / delete for one organizer table. */
export interface CrudApi<T, Input, Key = string> {
  list(eventId: string): Promise<T[]>;
  /** Without an id (or code) it creates, with one it updates. */
  upsert(input: Input): Promise<T>;
  remove(key: Key): Promise<void>;
}

export interface CleanupZonesAdminApi extends Omit<CrudApi<CleanupZone, CleanupZoneInput>, 'list'> {
  list(eventId: string, kind?: CleanupKind): Promise<CleanupZone[]>;
}

/** Organizer dashboard. Every function requires the organizer role. */
export interface AdminApi {
  teams: CrudApi<Team, TeamInput>;
  shifts: CrudApi<Shift, ShiftInput>;
  /** Keyed by { shift_id, user_id }. */
  assignments: CrudApi<ShiftAssignment, ShiftAssignmentInput, ShiftAssignmentInput>;
  tasks: CrudApi<Task, TaskInput>;
  /** Keyed by code. Leave `code` empty to generate one. */
  inviteCodes: CrudApi<InviteCode, InviteCodeInput>;
  artists: CrudApi<Artist, ArtistInput>;
  performances: CrudApi<Performance, PerformanceInput>;
  activations: CrudApi<Activation, ActivationInput>;
  infoPages: CrudApi<InfoPage, InfoPageInput>;
  contacts: CrudApi<Contact, ContactInput>;
  /** `list(eventId, kind)` returns only the zones of that kind ('cleanup' by default). */
  cleanupZones: CleanupZonesAdminApi;
  cleanupAssignments: CrudApi<CleanupAssignment, CleanupAssignmentInput>;
  /** Everyone with a crew role in the event, with their profile (pickers, assignment dialogs). */
  listMembers(eventId: string): Promise<CrewMember[]>;
  /**
   * Creates sign-in accounts (email + password) and adds them to the event with a role and team,
   * no invite code needed. Emails that already have an account just join (or change role).
   * One result per input row, in order; a bad row fails alone, the rest go through.
   */
  createAccounts(eventId: string, accounts: AccountInput[]): Promise<AccountResult[]>;
  /** live -> exit -> cleanup -> ended; every app switches screens via subscribeToPhase. */
  setEventPhase(eventId: string, phase: EventPhase): Promise<Event>;
  getLiveOverview(eventId: string): Promise<LiveOverview>;
}

interface MockCrudConfig<T, S extends z.ZodType> {
  get: () => T[];
  set: (items: T[]) => void;
  schema: S;
  keyOf: (item: T) => string;
  /** Key of the item the input points to, or undefined to create a new one. */
  inputKey: (data: z.output<S>) => string | undefined;
  build: (data: z.output<S>, existing: T | undefined) => T;
  inEvent: (item: T, eventId: string) => boolean;
}

function mockCrud<T, S extends z.ZodType, Key = string>(
  store: MockStore,
  config: MockCrudConfig<T, S>,
  keyToString: (key: Key) => string = (key) => key as unknown as string,
): CrudApi<T, z.input<S>, Key> {
  return {
    async list(eventId) {
      await delay();
      requireMockRole(store, ['organizer']);
      return config.get().filter((item) => config.inEvent(item, eventId));
    },
    async upsert(input) {
      await delay();
      requireMockRole(store, ['organizer']);
      const data = parseInput(config.schema, input);
      const key = config.inputKey(data);
      const items = config.get();
      const existing = key === undefined ? undefined : items.find((item) => config.keyOf(item) === key);
      const item = config.build(data, existing);
      config.set(existing ? items.map((i) => (i === existing ? item : i)) : [...items, item]);
      return item;
    },
    async remove(key) {
      await delay();
      requireMockRole(store, ['organizer']);
      const k = keyToString(key);
      config.set(config.get().filter((item) => config.keyOf(item) !== k));
    },
  };
}

const byId = <T extends { id: string }>(item: T) => item.id;
const sameEvent = <T extends { event_id: string }>(item: T, eventId: string) => item.event_id === eventId;

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const part = Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `ECHO-${part}`;
}

// ---------- Supabase ----------

const CLEANUP_PHOTOS_BUCKET = 'cleanup-photos';
export const CLEANUP_ZONE_COLUMNS = 'id, event_id, zone_id, kind, required_volunteers, checklist, status, verified_by, ai_plan';
export const CLEANUP_ASSIGNMENT_COLUMNS =
  'id, cleanup_zone_id, user_id, checklist_state, before_photo_path, after_photo_path, status, done_at';

/** Adds the signed photo URLs to cleanup assignment rows. Also used by the cleanup namespace. */
export async function withCleanupPhotoUrls(
  client: SupabaseClient,
  rows: Omit<CleanupAssignment, 'before_photo_url' | 'after_photo_url'>[],
): Promise<CleanupAssignment[]> {
  const [before, after] = await Promise.all([
    signedUrls(client, CLEANUP_PHOTOS_BUCKET, rows.map((r) => r.before_photo_path)),
    signedUrls(client, CLEANUP_PHOTOS_BUCKET, rows.map((r) => r.after_photo_path)),
  ]);
  return rows.map((r, i) => ({ ...r, before_photo_url: before[i] ?? null, after_photo_url: after[i] ?? null }));
}

/** Postgres errors a form can show. */
function writeError(error: { code?: string; message?: string }, what: string): RedirectApiError {
  if (error.code === '23503') return new RedirectApiError(`${what}: something it points to does not exist.`, 'invalid_input', error);
  if (error.code === '23505') return new RedirectApiError(`${what}: this already exists.`, 'invalid_input', error);
  if (error.code === '23514') return new RedirectApiError(`${what}: a value is not allowed.`, 'invalid_input', error);
  return toApiError(error, `Could not save the ${what.toLowerCase()}`);
}

interface RealCrudConfig<S extends z.ZodType> {
  table: string;
  columns: string;
  schema: S;
  what: string;
  /** Optional columns the mock resets to null when left out (upsert replaces the whole row). */
  nulls?: string[];
  order?: string;
}

export function realAdmin(client: SupabaseClient): AdminApi {
  async function requireOrganizer(eventId: string): Promise<void> {
    const { data, error } = await client.rpc('is_organizer', { p_event_id: eventId });
    if (error) throw toApiError(error, 'Could not check your role');
    if (data !== true) throw new RedirectApiError('Only organizers can do this.', 'forbidden');
  }

  /** Event of a row the user can see, or null (missing or hidden by RLS). */
  async function eventOf(table: string, match: Record<string, string>): Promise<string | null> {
    const { data, error } = await client.from(table).select('event_id').match(match).maybeSingle();
    if (error) throw toApiError(error, 'Could not load the item');
    return (data?.event_id as string | undefined) ?? null;
  }

  /** Delete like the mock: a missing key is a no-op, someone else's event is forbidden. */
  async function removeRow(table: string, match: Record<string, string>, what: string): Promise<void> {
    const eventId = await eventOf(table, match);
    if (!eventId) return;
    await requireOrganizer(eventId);
    const { error } = await client.from(table).delete().match(match);
    if (error) throw toApiError(error, `Could not delete the ${what.toLowerCase()}`);
  }

  async function list<T>(table: string, columns: string, eventId: string, order: string): Promise<T[]> {
    await requireOrganizer(eventId);
    const { data, error } = await client.from(table).select(columns).eq('event_id', eventId).order(order);
    if (error) throw toApiError(error, 'Could not load the list');
    return (data ?? []) as T[];
  }

  /** Tables keyed by `id` with an `event_id` column. */
  function crud<T, S extends z.ZodType>(config: RealCrudConfig<S>): CrudApi<T, z.input<S>> {
    return {
      list: (eventId) => list<T>(config.table, config.columns, eventId, config.order ?? 'id'),
      async upsert(input) {
        const { id, ...values } = parseInput(config.schema, input) as { id?: string; event_id: string };
        await requireOrganizer(values.event_id);
        const row = { ...Object.fromEntries((config.nulls ?? []).map((c) => [c, null])), ...values };
        const query = id
          ? client.from(config.table).update(row).eq('id', id).select(config.columns)
          : client.from(config.table).insert(row).select(config.columns);
        const { data, error } = await query;
        if (error) throw writeError(error, config.what);
        return requireWritten(data as T[] | null, config.what, 'not_found');
      },
      remove: (id) => removeRow(config.table, { id }, config.what),
    };
  }

  return {
    teams: crud<Team, typeof teamInputSchema>({
      table: 'teams', columns: 'id, event_id, name, color, lead_id', schema: teamInputSchema, what: 'Team', nulls: ['lead_id'],
    }),
    shifts: crud<Shift, typeof shiftInputSchema>({
      table: 'shifts', columns: 'id, event_id, team_id, post_poi_id, title, starts_at, ends_at', schema: shiftInputSchema,
      what: 'Shift', nulls: ['post_poi_id'], order: 'starts_at',
    }),

    assignments: {
      async list(eventId) {
        return list<ShiftAssignment>('shift_assignments', 'shift_id, user_id, checked_in_at, checked_out_at', eventId, 'shift_id');
      },
      async upsert(input) {
        const key = parseInput(shiftAssignmentInputSchema, input);
        const eventId = await eventOf('shifts', { id: key.shift_id });
        if (!eventId) throw new RedirectApiError('Shift not found.', 'not_found');
        await requireOrganizer(eventId);
        const columns = 'shift_id, user_id, checked_in_at, checked_out_at';
        const { data, error } = await client.from('shift_assignments').insert(key).select(columns);
        // Already assigned: return the existing row, like the mock.
        if (error?.code === '23505') {
          const existing = await client.from('shift_assignments').select(columns).match(key).single();
          if (existing.error) throw toApiError(existing.error, 'Could not load the assignment');
          return existing.data as ShiftAssignment;
        }
        if (error) throw writeError(error, 'Assignment');
        return requireWritten(data as ShiftAssignment[] | null, 'Assignment');
      },
      remove: (key) => removeRow('shift_assignments', { shift_id: key.shift_id, user_id: key.user_id }, 'Assignment'),
    },

    tasks: crud<Task, typeof taskInputSchema>({
      table: 'tasks', columns: 'id, event_id, shift_id, team_id, assignee_id, title, description, poi_id, status, priority, due_at',
      schema: taskInputSchema, what: 'Task', nulls: ['shift_id', 'team_id', 'assignee_id', 'description', 'poi_id', 'due_at'],
    }),

    inviteCodes: {
      list: (eventId) => list<InviteCode>('invite_codes', 'code, event_id, role, team_id, max_uses, used_count', eventId, 'code'),
      async upsert(input) {
        const data = parseInput(inviteCodeInputSchema, input);
        await requireOrganizer(data.event_id);
        const columns = 'code, event_id, role, team_id, max_uses, used_count';
        const row = { event_id: data.event_id, role: data.role, team_id: data.team_id ?? null, max_uses: data.max_uses ?? null };
        // A given code is created or updated (used_count is kept); an empty one is generated.
        for (let attempt = 0; attempt < 3; attempt++) {
          const { data: rows, error } = data.code
            ? await client.from('invite_codes').upsert({ code: data.code, ...row }, { onConflict: 'code' }).select(columns)
            : await client.from('invite_codes').insert({ code: generateCode(), ...row }).select(columns);
          if (error?.code === '23505' && !data.code) continue;
          if (error) throw writeError(error, 'Invite code');
          return requireWritten(rows as InviteCode[] | null, 'Invite code');
        }
        throw new RedirectApiError('Could not generate a free code, try again.', 'unknown');
      },
      remove: (code) => removeRow('invite_codes', { code }, 'Invite code'),
    },

    artists: crud<Artist, typeof artistInputSchema>({
      table: 'artists', columns: 'id, event_id, name, genre, image_url, bio, spotify_url, youtube_url', schema: artistInputSchema,
      what: 'Artist', nulls: ['genre', 'image_url', 'bio', 'spotify_url', 'youtube_url'], order: 'name',
    }),
    performances: crud<Performance, typeof performanceInputSchema>({
      table: 'performances', columns: 'id, event_id, artist_id, stage_poi_id, starts_at, ends_at, status, delay_min',
      schema: performanceInputSchema, what: 'Performance', order: 'starts_at',
    }),
    activations: crud<Activation, typeof activationInputSchema>({
      table: 'activations', columns: 'id, event_id, brand, title, description, poi_id, starts_at, ends_at, queue_level, image_url, seller_id',
      schema: activationInputSchema, what: 'Activation', nulls: ['description', 'poi_id', 'image_url', 'seller_id'], order: 'starts_at',
    }),
    infoPages: crud<InfoPage, typeof infoPageInputSchema>({
      table: 'info_pages', columns: 'id, event_id, audience, title, body_md, sort', schema: infoPageInputSchema,
      what: 'Info page', order: 'sort',
    }),
    contacts: crud<Contact, typeof contactInputSchema>({
      table: 'contacts', columns: 'id, event_id, name, role_label, phone, audience', schema: contactInputSchema, what: 'Contact',
    }),
    cleanupZones: (() => {
      const base = crud<CleanupZone, typeof cleanupZoneInputSchema>({
        table: 'cleanup_zones', columns: CLEANUP_ZONE_COLUMNS,
        schema: cleanupZoneInputSchema, what: 'Cleanup zone',
      });
      return {
        ...base,
        async list(eventId: string, kind: CleanupKind = 'cleanup') {
          return (await base.list(eventId)).filter((z) => z.kind === kind);
        },
      };
    })(),

    cleanupAssignments: {
      async list(eventId) {
        const rows = await list<CleanupAssignment>('cleanup_assignments', CLEANUP_ASSIGNMENT_COLUMNS, eventId, 'id');
        return withCleanupPhotoUrls(client, rows);
      },
      async upsert(input) {
        const { id, cleanup_zone_id, user_id } = parseInput(cleanupAssignmentInputSchema, input);
        const eventId = await eventOf('cleanup_zones', { id: cleanup_zone_id });
        if (!eventId) throw new RedirectApiError('Cleanup zone not found.', 'not_found');
        await requireOrganizer(eventId);
        const query = id
          ? client.from('cleanup_assignments').update({ cleanup_zone_id, user_id }).eq('id', id).select(CLEANUP_ASSIGNMENT_COLUMNS)
          : client.from('cleanup_assignments').insert({ cleanup_zone_id, user_id }).select(CLEANUP_ASSIGNMENT_COLUMNS);
        const { data, error } = await query;
        if (error) throw writeError(error, 'Cleanup assignment');
        const [row] = await withCleanupPhotoUrls(client, [requireWritten(data as CleanupAssignment[] | null, 'Cleanup assignment', 'not_found')]);
        return row!;
      },
      remove: (id) => removeRow('cleanup_assignments', { id }, 'Cleanup assignment'),
    },

    async listMembers(eventId) {
      const { data: role, error: roleError } = await client.rpc('my_role', { p_event_id: eventId });
      if (roleError) throw toApiError(roleError, 'Could not check your role');
      if (role !== 'organizer' && role !== 'lead') throw new RedirectApiError("You don't have access to this.", 'forbidden');
      const { data, error } = await client
        .from('event_members')
        .select('event_id, user_id, role, team_id, profile:profiles(id, display_name, phone)')
        .eq('event_id', eventId)
        .order('created_at');
      if (error) throw toApiError(error, 'Could not load the crew');
      return (data ?? []).flatMap(({ profile, ...membership }) =>
        profile ? [{ membership: membership as CrewMember['membership'], profile: profile as unknown as CrewMember['profile'] }] : [],
      );
    },

    async createAccounts(eventId, accounts) {
      const body = parseInput(createAccountsInputSchema, { event_id: eventId, accounts });
      await requireOrganizer(eventId);
      const { data, error } = await client.functions.invoke<{ results: AccountResult[] }>('create-accounts', { body });
      if (error) {
        const ctx = (error as { context?: Response }).context;
        if (!ctx?.status) throw new RedirectApiError('No connection. Check your internet and try again.', 'network', error);
        const detail = (await ctx.json().catch(() => null)) as { error?: string } | null;
        throw new RedirectApiError(detail?.error ?? 'Could not create the accounts.', ctx.status === 403 ? 'forbidden' : 'unknown', error);
      }
      return data?.results ?? [];
    },

    async setEventPhase(eventId, phase) {
      if (!EVENT_PHASES.includes(phase)) throw new RedirectApiError('Unknown phase.', 'invalid_input');
      await requireOrganizer(eventId);
      const { data, error } = await client
        .from('events')
        .update({ phase })
        .eq('id', eventId)
        .select('id, slug, name, starts_at, ends_at, venue_map_path, timezone, phase');
      if (error) throw toApiError(error, 'Could not change the phase');
      return requireWritten(data as Event[] | null, 'Event', 'not_found');
    },

    // Same numbers as the mock, computed from a few small queries.
    async getLiveOverview(eventId) {
      await requireOrganizer(eventId);
      const now = new Date();
      const nowIso = now.toISOString();
      const hourAgo = new Date(now.getTime() - 60 * 60 * 1000).toISOString();
      const [shifts, incidents, alerts] = await Promise.all([
        client.from('shifts').select('id, post_poi_id').eq('event_id', eventId).lte('starts_at', nowIso).gt('ends_at', nowIso),
        client.from('incidents').select('severity, ai_suggestion').eq('event_id', eventId).neq('status', 'resolved'),
        client.from('alerts').select('id', { count: 'exact', head: true }).eq('event_id', eventId).gt('created_at', hourAgo),
      ]);
      for (const r of [shifts, incidents, alerts]) if (r.error) throw toApiError(r.error, 'Could not load the overview');
      const active = shifts.data ?? [];
      const { data: onShift, error } = active.length
        ? await client
            .from('shift_assignments')
            .select('shift_id, checked_in_at, checked_out_at')
            .in('shift_id', active.map((s) => s.id as string))
        : { data: [], error: null };
      if (error) throw toApiError(error, 'Could not load the overview');
      const checkedIn = (onShift ?? []).filter((a) => a.checked_in_at && !a.checked_out_at);
      const posts = new Set(active.flatMap((s) => (s.post_poi_id ? [s.post_poi_id as string] : [])));
      const covered = new Set(
        active.filter((s) => s.post_poi_id && checkedIn.some((a) => a.shift_id === s.id)).map((s) => s.post_poi_id as string),
      );
      const open = incidents.data ?? [];
      return {
        posts_total: posts.size,
        posts_covered: covered.size,
        crew_on_shift: (onShift ?? []).length,
        crew_checked_in: checkedIn.length,
        open_incidents: open.length,
        critical_incidents: open.filter(
          (i) => (i.severity ?? (i.ai_suggestion as { severity?: string } | null)?.severity) === 'critical',
        ).length,
        alerts_last_hour: alerts.count ?? 0,
      };
    },
  };
}

// ---------- Mock ----------

export function mockAdmin(store: MockStore = mockStore): AdminApi {
  const shiftEvent = (shiftId: string) => store.shifts.find((s) => s.id === shiftId)?.event_id;
  const cleanupZoneEvent = (id: string) => store.cleanupZones.find((c) => c.id === id)?.event_id;

  return {
    teams: mockCrud(store, {
      get: () => store.teams, set: (v) => (store.teams = v), schema: teamInputSchema,
      keyOf: byId, inputKey: (d) => d.id, inEvent: sameEvent,
      build: (d, existing): Team => ({ id: existing?.id ?? newMockId(), event_id: d.event_id, name: d.name, color: d.color, lead_id: d.lead_id ?? null }),
    }),

    shifts: mockCrud(store, {
      get: () => store.shifts, set: (v) => (store.shifts = v), schema: shiftInputSchema,
      keyOf: byId, inputKey: (d) => d.id, inEvent: sameEvent,
      build: (d, existing): Shift => ({
        id: existing?.id ?? newMockId(), event_id: d.event_id, team_id: d.team_id, post_poi_id: d.post_poi_id ?? null,
        title: d.title, starts_at: d.starts_at, ends_at: d.ends_at,
      }),
    }),

    assignments: mockCrud<ShiftAssignment, typeof shiftAssignmentInputSchema, ShiftAssignmentInput>(
      store,
      {
        get: () => store.assignments, set: (v) => (store.assignments = v), schema: shiftAssignmentInputSchema,
        keyOf: (a) => `${a.shift_id}:${a.user_id}`, inputKey: (d) => `${d.shift_id}:${d.user_id}`,
        inEvent: (a, eventId) => shiftEvent(a.shift_id) === eventId,
        build: (d, existing) => existing ?? { shift_id: d.shift_id, user_id: d.user_id, checked_in_at: null, checked_out_at: null },
      },
      (key) => `${key.shift_id}:${key.user_id}`,
    ),

    tasks: mockCrud(store, {
      get: () => store.tasks, set: (v) => (store.tasks = v), schema: taskInputSchema,
      keyOf: byId, inputKey: (d) => d.id, inEvent: sameEvent,
      build: (d, existing): Task => ({
        id: existing?.id ?? newMockId(), event_id: d.event_id, shift_id: d.shift_id ?? null, team_id: d.team_id ?? null,
        assignee_id: d.assignee_id ?? null, title: d.title, description: d.description ?? null, poi_id: d.poi_id ?? null,
        status: d.status, priority: d.priority, due_at: d.due_at ?? null,
      }),
    }),

    inviteCodes: mockCrud(store, {
      get: () => store.inviteCodes, set: (v) => (store.inviteCodes = v), schema: inviteCodeInputSchema,
      keyOf: (c) => c.code, inputKey: (d) => d.code, inEvent: sameEvent,
      build: (d, existing): InviteCode => ({
        code: existing?.code ?? d.code ?? generateCode(), event_id: d.event_id, role: d.role, team_id: d.team_id ?? null,
        max_uses: d.max_uses ?? null, used_count: existing?.used_count ?? 0,
      }),
    }),

    artists: mockCrud(store, {
      get: () => store.artists, set: (v) => (store.artists = v), schema: artistInputSchema,
      keyOf: byId, inputKey: (d) => d.id, inEvent: sameEvent,
      build: (d, existing): Artist => ({
        id: existing?.id ?? newMockId(), event_id: d.event_id, name: d.name, genre: d.genre ?? null,
        image_url: d.image_url ?? null, bio: d.bio ?? null,
        spotify_url: d.spotify_url ?? null, youtube_url: d.youtube_url ?? null,
      }),
    }),

    performances: mockCrud(store, {
      get: () => store.performances, set: (v) => (store.performances = v), schema: performanceInputSchema,
      keyOf: byId, inputKey: (d) => d.id, inEvent: sameEvent,
      build: (d, existing): Performance => {
        const performance: Performance = {
          id: existing?.id ?? newMockId(), event_id: d.event_id, artist_id: d.artist_id, stage_poi_id: d.stage_poi_id,
          starts_at: d.starts_at, ends_at: d.ends_at, status: d.status, delay_min: d.delay_min,
        };
        if (existing) emit(store, 'performances', performance);
        return performance;
      },
    }),

    activations: mockCrud(store, {
      get: () => store.activations, set: (v) => (store.activations = v), schema: activationInputSchema,
      keyOf: byId, inputKey: (d) => d.id, inEvent: sameEvent,
      build: (d, existing): Activation => ({
        id: existing?.id ?? newMockId(), event_id: d.event_id, brand: d.brand, title: d.title,
        description: d.description ?? null, poi_id: d.poi_id ?? null, starts_at: d.starts_at, ends_at: d.ends_at,
        queue_level: d.queue_level, image_url: d.image_url ?? null, seller_id: d.seller_id ?? null,
      }),
    }),

    infoPages: mockCrud(store, {
      get: () => store.infoPages, set: (v) => (store.infoPages = v), schema: infoPageInputSchema,
      keyOf: byId, inputKey: (d) => d.id, inEvent: sameEvent,
      build: (d, existing): InfoPage => ({
        id: existing?.id ?? newMockId(), event_id: d.event_id, audience: d.audience, title: d.title, body_md: d.body_md, sort: d.sort,
      }),
    }),

    contacts: mockCrud(store, {
      get: () => store.contacts, set: (v) => (store.contacts = v), schema: contactInputSchema,
      keyOf: byId, inputKey: (d) => d.id, inEvent: sameEvent,
      build: (d, existing): Contact => ({
        id: existing?.id ?? newMockId(), event_id: d.event_id, name: d.name, role_label: d.role_label, phone: d.phone, audience: d.audience,
      }),
    }),

    cleanupZones: (() => {
      const base = mockCrud(store, {
      get: () => store.cleanupZones, set: (v) => (store.cleanupZones = v), schema: cleanupZoneInputSchema,
      keyOf: byId, inputKey: (d) => d.id, inEvent: sameEvent,
      build: (d, existing): CleanupZone => ({
        id: existing?.id ?? newMockId(), event_id: d.event_id, zone_id: d.zone_id, kind: d.kind, required_volunteers: d.required_volunteers,
        checklist: d.checklist, status: existing?.status ?? 'todo', verified_by: existing?.verified_by ?? null,
        ai_plan: existing?.ai_plan ?? null,
      }),
      });
      return {
        ...base,
        async list(eventId: string, kind: CleanupKind = 'cleanup') {
          return (await base.list(eventId)).filter((z) => z.kind === kind);
        },
      };
    })(),

    cleanupAssignments: mockCrud(store, {
      get: () => store.cleanupAssignments, set: (v) => (store.cleanupAssignments = v), schema: cleanupAssignmentInputSchema,
      keyOf: byId, inputKey: (d) => d.id, inEvent: (a, eventId) => cleanupZoneEvent(a.cleanup_zone_id) === eventId,
      build: (d, existing): CleanupAssignment =>
        existing
          ? { ...existing, cleanup_zone_id: d.cleanup_zone_id, user_id: d.user_id }
          : {
              id: newMockId(), cleanup_zone_id: d.cleanup_zone_id, user_id: d.user_id, checklist_state: {},
              before_photo_path: null, after_photo_path: null, before_photo_url: null, after_photo_url: null,
              status: 'todo', done_at: null,
            },
    }),

    async listMembers(eventId) {
      await delay();
      requireMockRole(store, ['organizer', 'lead']);
      return store.memberships
        .filter((m) => m.event_id === eventId)
        .flatMap((membership) => {
          const p = store.profiles.find((x) => x.id === membership.user_id);
          return p ? [{ membership, profile: { id: p.id, display_name: p.display_name, phone: p.phone } }] : [];
        });
    },

    async createAccounts(eventId, accounts) {
      await delay();
      const me = requireMockRole(store, ['organizer']);
      const { accounts: rows } = parseInput(createAccountsInputSchema, { event_id: eventId, accounts });
      return rows.map((row): AccountResult => {
        const team_id = row.role === 'organizer' ? null : (row.team_id ?? null);
        const base = { email: row.email, display_name: row.display_name, role: row.role, team_id, user_id: null, password: null };
        if (team_id && !store.teams.some((t) => t.id === team_id && t.event_id === eventId)) {
          return { ...base, status: 'failed', error: 'Unknown team.' };
        }
        let account = allMockAccounts.find((a) => a.email === row.email);
        const isNew = !account;
        if (!account) {
          const profile = { id: newMockId(), display_name: row.display_name, phone: row.phone ?? null, push_token: null };
          account = { email: row.email, role: row.role, team_id, profile };
          // Mock sign-in looks here, so the new account can log in right away (any password works).
          allMockAccounts.push(account);
          store.profiles = [...store.profiles, profile];
        }
        const userId = account.profile.id;
        if (userId === me.user_id) return { ...base, user_id: userId, status: 'failed', error: "You can't change your own role here." };
        const existing = store.memberships.find((m) => m.event_id === eventId && m.user_id === userId);
        store.memberships = [
          ...store.memberships.filter((m) => m !== existing),
          { event_id: eventId, user_id: userId, role: row.role, team_id },
        ];
        return {
          ...base,
          user_id: userId,
          status: isNew ? 'created' : existing ? 'updated' : 'added',
          password: isNew ? (row.password ?? 'demo') : null,
          error: null,
        };
      });
    },

    async setEventPhase(eventId, phase) {
      await delay();
      requireMockRole(store, ['organizer']);
      if (!EVENT_PHASES.includes(phase)) throw new RedirectApiError('Unknown phase.', 'invalid_input');
      if (store.event.id !== eventId) throw new RedirectApiError('Event not found.', 'not_found');
      store.event = { ...store.event, phase };
      emit(store, 'phase', phase);
      return { ...store.event };
    },

    async getLiveOverview(eventId) {
      await delay();
      requireMockRole(store, ['organizer']);
      const now = Date.now();
      const activeShifts = store.shifts.filter((s) => s.event_id === eventId && isNow(s, now));
      const onShift = store.assignments.filter((a) => activeShifts.some((s) => s.id === a.shift_id));
      const checkedIn = onShift.filter((a) => a.checked_in_at && !a.checked_out_at);
      const posts = new Set(activeShifts.flatMap((s) => (s.post_poi_id ? [s.post_poi_id] : [])));
      const covered = new Set(
        activeShifts
          .filter((s) => s.post_poi_id && checkedIn.some((a) => a.shift_id === s.id))
          .map((s) => s.post_poi_id as string),
      );
      const open = store.incidents.filter((i) => i.event_id === eventId && i.status !== 'resolved');
      return {
        posts_total: posts.size,
        posts_covered: covered.size,
        crew_on_shift: onShift.length,
        crew_checked_in: checkedIn.length,
        open_incidents: open.length,
        critical_incidents: open.filter((i) => (i.severity ?? i.ai_suggestion?.severity) === 'critical').length,
        alerts_last_hour: store.alerts.filter(
          (a) => a.event_id === eventId && now - new Date(a.created_at).getTime() < 60 * 60 * 1000,
        ).length,
      };
    },
  };
}
