import type { z } from 'zod';
import type {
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
import type { EventPhase } from '../types/enums';
import { EVENT_PHASES } from '../types/enums';
import { newMockId } from '../mocks/ids';
import { delay, emit, mockStore, type MockStore } from '../mocks/store';
import {
  activationInputSchema,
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
import { RedirectApiError } from './errors';
import { parseInput, requireMockRole } from './helpers';

/** list / create-or-update / delete for one organizer table. */
export interface CrudApi<T, Input, Key = string> {
  list(eventId: string): Promise<T[]>;
  /** Without an id (or code) it creates, with one it updates. */
  upsert(input: Input): Promise<T>;
  remove(key: Key): Promise<void>;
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
  cleanupZones: CrudApi<CleanupZone, CleanupZoneInput>;
  cleanupAssignments: CrudApi<CleanupAssignment, CleanupAssignmentInput>;
  /** Everyone with a crew role in the event, with their profile (pickers, assignment dialogs). */
  listMembers(eventId: string): Promise<CrewMember[]>;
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
        queue_level: d.queue_level, image_url: d.image_url ?? null,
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

    cleanupZones: mockCrud(store, {
      get: () => store.cleanupZones, set: (v) => (store.cleanupZones = v), schema: cleanupZoneInputSchema,
      keyOf: byId, inputKey: (d) => d.id, inEvent: sameEvent,
      build: (d, existing): CleanupZone => ({
        id: existing?.id ?? newMockId(), event_id: d.event_id, zone_id: d.zone_id, required_volunteers: d.required_volunteers,
        checklist: d.checklist, status: existing?.status ?? 'todo', verified_by: existing?.verified_by ?? null,
        ai_plan: existing?.ai_plan ?? null,
      }),
    }),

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
