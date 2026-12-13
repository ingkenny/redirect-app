import type { InviteCode, Membership, Profile, Shift, ShiftAssignment, Task, Team } from '../types/domain';
import type { Role } from '../types/enums';
import { buildRosterAssignments, buildRosterShifts, buildRosterTasks, rosterAccounts, rosterTeams } from './crew-roster';
import { EVENT_ID, POI_IDS, SHIFT_IDS, TEAM_IDS, USER_IDS, taskId } from './ids';

const event_id = EVENT_ID;
const MIN = 60 * 1000;
const HOUR = 60 * MIN;

export const mockTeams: Team[] = [
  { id: TEAM_IDS.entrance, event_id, name: 'Entrance', color: '#F97316', lead_id: USER_IDS.lead },
  { id: TEAM_IDS.stageCrew, event_id, name: 'Stage Crew', color: '#8B5CF6', lead_id: USER_IDS.elena },
  { id: TEAM_IDS.infoWater, event_id, name: 'Info & Water', color: '#06B6D4', lead_id: USER_IDS.sara },
  { id: TEAM_IDS.medical, event_id, name: 'Medical', color: '#EF4444', lead_id: USER_IDS.irina },
  ...rosterTeams,
];

/** Demo accounts. Same emails exist in seed.sql with DEMO_PASSWORD. */
export interface MockAccount {
  email: string;
  role: Role;
  profile: Profile;
  team_id: string | null;
}

const profile = (id: string, display_name: string, phone: string): Profile => ({
  id, display_name, phone, push_token: null,
});

export const mockAccounts: MockAccount[] = [
  { email: 'organizer@redirect.demo', role: 'organizer', team_id: null, profile: profile(USER_IDS.organizer, 'Ana Popescu', '+40700000001') },
  { email: 'lead@redirect.demo', role: 'lead', team_id: TEAM_IDS.entrance, profile: profile(USER_IDS.lead, 'Mihai Ionescu', '+40700000002') },
  { email: 'staff@redirect.demo', role: 'staff', team_id: TEAM_IDS.entrance, profile: profile(USER_IDS.staff, 'Ioana Dumitru', '+40700000003') },
  { email: 'volunteer@redirect.demo', role: 'volunteer', team_id: TEAM_IDS.entrance, profile: profile(USER_IDS.volunteer, 'Andrei Stan', '+40700000004') },
];

/** Crew without a demo login, so teams, check-ins and cleanup look populated. */
const otherCrew: { profile: Profile; role: Role; team_id: string }[] = [
  { profile: profile(USER_IDS.elena, 'Elena Radu', '+40700000005'), role: 'lead', team_id: TEAM_IDS.stageCrew },
  { profile: profile(USER_IDS.vlad, 'Vlad Marin', '+40700000006'), role: 'volunteer', team_id: TEAM_IDS.stageCrew },
  { profile: profile(USER_IDS.sara, 'Sara Toma', '+40700000007'), role: 'lead', team_id: TEAM_IDS.infoWater },
  { profile: profile(USER_IDS.radu, 'Radu Pavel', '+40700000008'), role: 'volunteer', team_id: TEAM_IDS.infoWater },
  { profile: profile(USER_IDS.irina, 'Dr. Irina Lupu', '+40700000009'), role: 'lead', team_id: TEAM_IDS.medical },
  { profile: profile(USER_IDS.tudor, 'Tudor Neagu', '+40700000010'), role: 'staff', team_id: TEAM_IDS.medical },
  { profile: profile(USER_IDS.bianca, 'Bianca Moldovan', '+40700000011'), role: 'volunteer', team_id: TEAM_IDS.entrance },
  { profile: profile(USER_IDS.paul, 'Paul Georgescu', '+40700000012'), role: 'volunteer', team_id: TEAM_IDS.infoWater },
];

/**
 * The seller demo account (runs the Fizzwave stand). Kept out of mockAccounts so the
 * mobile crew picker doesn't offer it; the web dashboard can show it.
 */
export const mockSellerAccount: MockAccount = {
  email: 'seller@redirect.demo', role: 'seller', team_id: null, profile: profile(USER_IDS.seller, 'Daria Enache', '+40700000013'),
};

/** Every demo login (crew + seller + the bigger roster in crew-roster.ts). */
export const allMockAccounts: MockAccount[] = [...mockAccounts, mockSellerAccount, ...rosterAccounts];

export const mockProfiles: Profile[] = [...allMockAccounts, ...otherCrew].map((m) => m.profile);

export const mockMemberships: Membership[] = [...allMockAccounts, ...otherCrew].map((m) => ({
  event_id,
  user_id: m.profile.id,
  role: m.role,
  team_id: m.team_id,
}));

export const mockInviteCodes: InviteCode[] = [
  { code: 'ECHO-LEAD', event_id, role: 'lead', team_id: TEAM_IDS.entrance, max_uses: null, used_count: 0 },
  { code: 'ECHO-STAFF', event_id, role: 'staff', team_id: TEAM_IDS.entrance, max_uses: null, used_count: 0 },
  { code: 'ECHO-VOL', event_id, role: 'volunteer', team_id: TEAM_IDS.entrance, max_uses: null, used_count: 0 },
  { code: 'ECHO-SELLER', event_id, role: 'seller', team_id: null, max_uses: null, used_count: 0 },
];

const at = (now: number, offset: number) => new Date(now + offset).toISOString();

export function buildMockShifts(now: number): Shift[] {
  const s = (id: string, team_id: string, post_poi_id: string, title: string, from: number, to: number): Shift => ({
    id, event_id, team_id, post_poi_id, title, starts_at: at(now, from), ends_at: at(now, to),
  });
  return [
    s(SHIFT_IDS.northGate, TEAM_IDS.entrance, POI_IDS.postNorthGate, 'North Entrance – evening', -2 * HOUR, 3.5 * HOUR),
    // The staff demo account stands at an exit, so the exit-gate screen has data.
    s(SHIFT_IDS.exitNorth, TEAM_IDS.entrance, POI_IDS.exitNorth, 'Exit A gate', -1 * HOUR, 3 * HOUR),
    s(SHIFT_IDS.barrier, TEAM_IDS.stageCrew, POI_IDS.postBarrier, 'Main Stage barrier', -3 * HOUR, 2 * HOUR),
    s(SHIFT_IDS.infoWater, TEAM_IDS.infoWater, POI_IDS.postInfo, 'Info & water point', -2 * HOUR, 2 * HOUR),
    s(SHIFT_IDS.lifeguard, TEAM_IDS.medical, POI_IDS.postLifeguard, 'Lifeguard & first aid', -4 * HOUR, 4 * HOUR),
    s(SHIFT_IDS.northGateLate, TEAM_IDS.entrance, POI_IDS.postNorthGate, 'North Entrance – late', 3.5 * HOUR, 7 * HOUR),
    ...buildRosterShifts(now),
  ];
}

export function buildMockAssignments(now: number): ShiftAssignment[] {
  const a = (shift_id: string, user_id: string, checkedInAgo: number | null): ShiftAssignment => ({
    shift_id,
    user_id,
    checked_in_at: checkedInAgo === null ? null : at(now, -checkedInAgo),
    checked_out_at: null,
  });
  return [
    a(SHIFT_IDS.northGate, USER_IDS.lead, 2 * HOUR),
    // Not checked in yet: the volunteer demo starts with "Check in".
    a(SHIFT_IDS.northGate, USER_IDS.volunteer, null),
    a(SHIFT_IDS.exitNorth, USER_IDS.staff, 55 * MIN),
    a(SHIFT_IDS.barrier, USER_IDS.elena, 3 * HOUR),
    a(SHIFT_IDS.barrier, USER_IDS.vlad, 170 * MIN),
    a(SHIFT_IDS.infoWater, USER_IDS.sara, 2 * HOUR),
    a(SHIFT_IDS.infoWater, USER_IDS.radu, null),
    a(SHIFT_IDS.infoWater, USER_IDS.paul, 100 * MIN),
    a(SHIFT_IDS.lifeguard, USER_IDS.irina, 4 * HOUR),
    a(SHIFT_IDS.lifeguard, USER_IDS.tudor, 230 * MIN),
    a(SHIFT_IDS.northGateLate, USER_IDS.bianca, null),
    ...buildRosterAssignments(now),
  ];
}

export function buildMockTasks(now: number): Task[] {
  const t = (
    n: number, title: string, team_id: string, assignee_id: string | null, shift_id: string | null,
    status: Task['status'], priority: Task['priority'], poi_id: string | null = null,
    description: string | null = null, dueIn: number | null = null,
  ): Task => ({
    id: taskId(n), event_id, shift_id, team_id, assignee_id, title, description, poi_id, status, priority,
    due_at: dueIn === null ? null : at(now, dueIn),
  });
  return [
    t(1, 'Hand out wristbands at North Entrance', TEAM_IDS.entrance, USER_IDS.volunteer, SHIFT_IDS.northGate, 'in_progress', 'high', POI_IDS.postNorthGate, 'Check the ticket QR first, then the wristband colour for the day.'),
    t(2, 'Check queue barriers every 30 min', TEAM_IDS.entrance, USER_IDS.volunteer, SHIFT_IDS.northGate, 'todo', 'normal', POI_IDS.entranceNorth, null, 30 * MIN),
    t(3, 'Report the Exit A queue every 30 min', TEAM_IDS.entrance, USER_IDS.staff, SHIFT_IDS.exitNorth, 'todo', 'normal', POI_IDS.exitNorth, 'Use the gate screen: Free / Busy / Packed + minutes.', 20 * MIN),
    t(4, 'Keep the Exit A lane clear of bikes', TEAM_IDS.entrance, USER_IDS.staff, SHIFT_IDS.exitNorth, 'todo', 'low', POI_IDS.exitNorth),
    t(5, 'Brief the late North Entrance shift', TEAM_IDS.entrance, USER_IDS.lead, SHIFT_IDS.northGate, 'todo', 'normal', POI_IDS.postNorthGate, null, 3 * HOUR),
    t(6, 'Collect lost & found from the Info Point', TEAM_IDS.entrance, USER_IDS.lead, SHIFT_IDS.northGate, 'done', 'low', POI_IDS.info),
    t(7, 'Restock water at the barrier', TEAM_IDS.stageCrew, USER_IDS.vlad, SHIFT_IDS.barrier, 'todo', 'high', POI_IDS.postBarrier),
    t(8, 'Replace the torn banner at North Entrance', TEAM_IDS.entrance, null, null, 'todo', 'low', POI_IDS.entranceNorth),
    ...buildRosterTasks(now),
  ];
}
