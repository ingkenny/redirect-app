// In-memory state behind createRedirectApi({ mock: true }).
// It is a module-level singleton so that setMockPhase() and the app's api
// instance see the same data. Mutations (join, phase change...) persist
// until the app reloads.

import type { AuthUser, Event, InviteCode, Membership, Profile, Team } from '../types/domain';
import type { EventPhase } from '../types/enums';
import { mockAccounts, mockInviteCodes, mockMemberships, mockTeams } from './crew';
import { buildMockEvent } from './event';

type Listener<T> = (value: T) => void;

// structuredClone is not available on every React Native engine.
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export interface MockStore {
  event: Event;
  teams: Team[];
  profiles: Profile[];
  memberships: Membership[];
  inviteCodes: InviteCode[];
  currentUser: AuthUser | null;
  authListeners: Set<Listener<AuthUser | null>>;
  phaseListeners: Set<Listener<EventPhase>>;
}

function createMockStore(): MockStore {
  return {
    event: buildMockEvent(),
    teams: clone(mockTeams),
    profiles: mockAccounts.map((a) => ({ ...a.profile })),
    memberships: clone(mockMemberships),
    inviteCodes: clone(mockInviteCodes),
    currentUser: null,
    authListeners: new Set(),
    phaseListeners: new Set(),
  };
}

export const mockStore: MockStore = createMockStore();

/** Simulated network latency, 200-400 ms. */
export function delay(): Promise<void> {
  const ms = 200 + Math.random() * 200;
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function setMockUser(user: AuthUser | null): void {
  mockStore.currentUser = user;
  mockStore.authListeners.forEach((cb) => cb(user));
}

/** Lets anyone demo every phase without the backend. */
export function setMockPhase(phase: EventPhase): void {
  mockStore.event = { ...mockStore.event, phase };
  mockStore.phaseListeners.forEach((cb) => cb(phase));
}
