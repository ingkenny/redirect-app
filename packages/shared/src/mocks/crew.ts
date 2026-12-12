import type { InviteCode, Membership, Profile, Team } from '../types/domain';
import type { Role } from '../types/enums';
import { EVENT_ID, TEAM_IDS, USER_IDS } from './ids';

export const mockTeams: Team[] = [
  { id: TEAM_IDS.entrance, event_id: EVENT_ID, name: 'Entrance', color: '#F97316', lead_id: USER_IDS.lead },
  { id: TEAM_IDS.stageCrew, event_id: EVENT_ID, name: 'Stage Crew', color: '#8B5CF6', lead_id: null },
  { id: TEAM_IDS.infoWater, event_id: EVENT_ID, name: 'Info & Water', color: '#06B6D4', lead_id: null },
  { id: TEAM_IDS.medical, event_id: EVENT_ID, name: 'Medical', color: '#EF4444', lead_id: null },
];

/** Demo accounts. Same emails exist in seed.sql with DEMO_PASSWORD. */
export interface MockAccount {
  email: string;
  role: Role;
  profile: Profile;
  team_id: string | null;
}

export const mockAccounts: MockAccount[] = [
  {
    email: 'organizer@redirect.demo',
    role: 'organizer',
    team_id: null,
    profile: { id: USER_IDS.organizer, display_name: 'Ana Popescu', phone: '+40700000001', push_token: null },
  },
  {
    email: 'lead@redirect.demo',
    role: 'lead',
    team_id: TEAM_IDS.entrance,
    profile: { id: USER_IDS.lead, display_name: 'Mihai Ionescu', phone: '+40700000002', push_token: null },
  },
  {
    email: 'staff@redirect.demo',
    role: 'staff',
    team_id: TEAM_IDS.entrance,
    profile: { id: USER_IDS.staff, display_name: 'Ioana Dumitru', phone: '+40700000003', push_token: null },
  },
  {
    email: 'volunteer@redirect.demo',
    role: 'volunteer',
    team_id: TEAM_IDS.entrance,
    profile: { id: USER_IDS.volunteer, display_name: 'Andrei Stan', phone: '+40700000004', push_token: null },
  },
];

export const mockMemberships: Membership[] = mockAccounts.map((a) => ({
  event_id: EVENT_ID,
  user_id: a.profile.id,
  role: a.role,
  team_id: a.team_id,
}));

export const mockInviteCodes: InviteCode[] = [
  { code: 'ECHO-LEAD', event_id: EVENT_ID, role: 'lead', team_id: TEAM_IDS.entrance, max_uses: null, used_count: 0 },
  { code: 'ECHO-STAFF', event_id: EVENT_ID, role: 'staff', team_id: TEAM_IDS.entrance, max_uses: null, used_count: 0 },
  { code: 'ECHO-VOL', event_id: EVENT_ID, role: 'volunteer', team_id: TEAM_IDS.entrance, max_uses: null, used_count: 0 },
];
