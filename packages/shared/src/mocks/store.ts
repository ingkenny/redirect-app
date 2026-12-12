// In-memory state behind createRedirectApi({ mock: true }).
// It is a module-level singleton so that setMockPhase() and the app's api
// instance see the same data. Mutations persist until the app reloads.
// Times are computed once, relative to when the app started.

import type {
  Activation,
  Alert,
  Artist,
  AuthUser,
  CleanupAssignment,
  CleanupChange,
  CleanupZone,
  Contact,
  Event,
  Favorite,
  GateStatus,
  Incident,
  InfoPage,
  InviteCode,
  Membership,
  Moment,
  Offer,
  OfferChange,
  OfferClaim,
  Performance,
  Poi,
  Profile,
  Recap,
  Shift,
  ShiftAssignment,
  Task,
  Team,
  ShuttleDeparture,
  ShuttleLine,
  Zone,
  ZoneCrowd,
} from '../types/domain';
import type { EventPhase } from '../types/enums';
import { buildMockActivations } from './activations';
import { buildMockAlerts } from './alerts';
import { buildMockCleanupAssignments, buildMockCleanupZones } from './cleanup';
import {
  buildMockAssignments,
  buildMockShifts,
  buildMockTasks,
  mockInviteCodes,
  mockMemberships,
  mockProfiles,
  mockTeams,
} from './crew';
import { buildMockEvent } from './event';
import { buildMockGateStatuses } from './exits';
import { buildMockIncidents } from './incidents';
import { mockContacts, mockInfoPages } from './info';
import { mockArtists, buildMockPerformances } from './lineup';
import { buildMockZoneCrowd, mockPois, mockZones } from './map';
import { buildMockOfferClaims, buildMockOffers } from './offers';
import { buildMockMoments, buildMockRecaps } from './recap';
import { buildMockDepartures, mockShuttleLines } from './transport';

// structuredClone is not available on every React Native engine.
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

/** Payload type of every mock realtime channel. */
export interface MockChannels {
  auth: AuthUser | null;
  phase: EventPhase;
  alerts: Alert;
  incidents: Incident;
  performances: Performance;
  activations: Activation;
  exits: GateStatus;
  cleanup: CleanupChange;
  checkIns: ShiftAssignment;
  zoneCrowd: ZoneCrowd;
  departures: ShuttleDeparture;
  offers: OfferChange;
}

type Listeners = { [K in keyof MockChannels]: Set<(value: MockChannels[K]) => void> };

export interface MockStore {
  startedAt: number;
  event: Event;
  teams: Team[];
  profiles: Profile[];
  memberships: Membership[];
  inviteCodes: InviteCode[];
  zones: Zone[];
  pois: Poi[];
  zoneCrowd: ZoneCrowd[];
  gateStatuses: GateStatus[];
  shifts: Shift[];
  assignments: ShiftAssignment[];
  tasks: Task[];
  incidents: Incident[];
  alerts: Alert[];
  artists: Artist[];
  performances: Performance[];
  /** Performances whose status was set by hand; the clock no longer drives them. */
  manualPerformanceIds: Set<string>;
  activations: Activation[];
  favorites: Favorite[];
  infoPages: InfoPage[];
  contacts: Contact[];
  cleanupZones: CleanupZone[];
  cleanupAssignments: CleanupAssignment[];
  moments: Moment[];
  recaps: Recap[];
  shuttleLines: ShuttleLine[];
  departures: ShuttleDeparture[];
  offers: Offer[];
  offerClaims: OfferClaim[];
  currentUser: AuthUser | null;
  listeners: Listeners;
}

function createMockStore(): MockStore {
  const now = Date.now();
  return {
    startedAt: now,
    event: buildMockEvent(now),
    teams: clone(mockTeams),
    profiles: clone(mockProfiles),
    memberships: clone(mockMemberships),
    inviteCodes: clone(mockInviteCodes),
    zones: clone(mockZones),
    pois: clone(mockPois),
    zoneCrowd: buildMockZoneCrowd(now),
    gateStatuses: buildMockGateStatuses(now),
    shifts: buildMockShifts(now),
    assignments: buildMockAssignments(now),
    tasks: buildMockTasks(now),
    incidents: buildMockIncidents(now),
    alerts: buildMockAlerts(now),
    artists: clone(mockArtists),
    performances: buildMockPerformances(now),
    manualPerformanceIds: new Set(),
    activations: buildMockActivations(now),
    favorites: [],
    infoPages: clone(mockInfoPages),
    contacts: clone(mockContacts),
    cleanupZones: buildMockCleanupZones(),
    cleanupAssignments: buildMockCleanupAssignments(now),
    moments: buildMockMoments(now),
    recaps: buildMockRecaps(now),
    shuttleLines: clone(mockShuttleLines),
    departures: buildMockDepartures(now),
    offers: buildMockOffers(now),
    offerClaims: buildMockOfferClaims(now),
    currentUser: null,
    listeners: {
      auth: new Set(),
      phase: new Set(),
      alerts: new Set(),
      incidents: new Set(),
      performances: new Set(),
      activations: new Set(),
      exits: new Set(),
      cleanup: new Set(),
      checkIns: new Set(),
      zoneCrowd: new Set(),
      departures: new Set(),
      offers: new Set(),
    },
  };
}

export const mockStore: MockStore = createMockStore();

/** Simulated network latency, 200-400 ms. */
export function delay(): Promise<void> {
  const ms = 200 + Math.random() * 200;
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const nowIso = () => new Date().toISOString();

export function emit<K extends keyof MockChannels>(store: MockStore, channel: K, value: MockChannels[K]): void {
  (store.listeners[channel] as Set<(v: MockChannels[K]) => void>).forEach((cb) => cb(value));
}

/**
 * Adds a listener. `onFirst` runs when the channel gets its first listener and
 * may return a stop function, which runs when the last listener leaves
 * (used for the fake alert feed and the drifting exit queues).
 */
export function listen<K extends keyof MockChannels>(
  store: MockStore,
  channel: K,
  callback: (value: MockChannels[K]) => void,
  onFirst?: () => () => void,
): () => void {
  const set = store.listeners[channel] as Set<(v: MockChannels[K]) => void>;
  if (set.size === 0 && onFirst) stoppers.set(channel, onFirst());
  set.add(callback);
  return () => {
    set.delete(callback);
    if (set.size === 0) {
      stoppers.get(channel)?.();
      stoppers.delete(channel);
    }
  };
}

const stoppers = new Map<keyof MockChannels, () => void>();

export function setMockUser(user: AuthUser | null): void {
  mockStore.currentUser = user;
  emit(mockStore, 'auth', user);
}

/** Lets anyone demo every phase without the backend. */
export function setMockPhase(phase: EventPhase): void {
  mockStore.event = { ...mockStore.event, phase };
  emit(mockStore, 'phase', phase);
}

/** The signed-in user's membership in the demo event, or null (festival-goer / signed out). */
export function currentMembership(store: MockStore): Membership | null {
  const user = store.currentUser;
  if (!user) return null;
  return store.memberships.find((m) => m.event_id === store.event.id && m.user_id === user.id) ?? null;
}
