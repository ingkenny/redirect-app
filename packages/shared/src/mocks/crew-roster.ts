// A bigger demo crew for Echo Fields 2026: more logins in every role, two more teams
// (Security, Cleanup) and shifts + tasks over both festival days, so the shifts,
// check-in delays, teams and tasks screens look like a real festival.
// Every account logs in with DEMO_PASSWORD. Times are relative to `now`, like the
// other mocks: day 1 is the festival day under way (now - 6 h .. now + 10 h),
// day 2 runs from now + 18 h to now + 30 h.
import type { Profile, Shift, ShiftAssignment, Task, Team } from '../types/domain';
import type { Role } from '../types/enums';
import { crewId, EVENT_ID, POI_IDS, shiftId, taskId, TEAM_IDS, USER_IDS } from './ids';

const event_id = EVENT_ID;
const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const at = (now: number, offset: number) => new Date(now + offset).toISOString();

export const rosterTeams: Team[] = [
  { id: TEAM_IDS.security, event_id, name: 'Security', color: '#EAB308', lead_id: crewId(28) },
  { id: TEAM_IDS.cleanup, event_id, name: 'Cleanup & Recycling', color: '#22C55E', lead_id: crewId(33) },
];

export interface RosterAccount {
  email: string;
  role: Role;
  team_id: string | null;
  profile: Profile;
}

const person = (n: number, display_name: string, email: string, role: Role, team_id: string | null): RosterAccount => ({
  email: `${email}@redirect.demo`,
  role,
  team_id,
  profile: { id: crewId(n), display_name, phone: `+407000000${String(n).padStart(2, '0')}`, push_token: null },
});

const { entrance, stageCrew, infoWater, medical, security, cleanup } = TEAM_IDS;

/** New logins: one more organizer, staff and volunteers in every team, two new teams, three more sellers. */
export const rosterAccounts: RosterAccount[] = [
  person(40, 'Bogdan Iordache', 'bogdan.iordache', 'organizer', null),
  // Entrance
  person(14, 'Cristian Dobre', 'cristian.dobre', 'staff', entrance),
  person(15, 'Larisa Nistor', 'larisa.nistor', 'volunteer', entrance),
  person(16, 'Alexandru Ciobanu', 'alexandru.ciobanu', 'volunteer', entrance),
  person(17, 'Diana Pop', 'diana.pop', 'volunteer', entrance),
  // Stage Crew
  person(18, 'Ștefan Barbu', 'stefan.barbu', 'staff', stageCrew),
  person(19, 'Cosmin Oprea', 'cosmin.oprea', 'volunteer', stageCrew),
  person(20, 'Alina Munteanu', 'alina.munteanu', 'volunteer', stageCrew),
  person(21, 'Gabriel Stoica', 'gabriel.stoica', 'volunteer', stageCrew),
  // Info & Water
  person(22, 'Teodora Lazăr', 'teodora.lazar', 'staff', infoWater),
  person(23, 'Mara Constantin', 'mara.constantin', 'volunteer', infoWater),
  person(24, 'Victor Sima', 'victor.sima', 'volunteer', infoWater),
  // Medical
  person(25, 'Dr. Adrian Popa', 'adrian.popa', 'staff', medical),
  person(26, 'Corina Florea', 'corina.florea', 'volunteer', medical),
  person(27, 'Emil Dragomir', 'emil.dragomir', 'volunteer', medical),
  // Security (new team)
  person(28, 'Laurențiu Bălan', 'laurentiu.balan', 'lead', security),
  person(29, 'Nicoleta Ene', 'nicoleta.ene', 'staff', security),
  person(30, 'Florin Zamfir', 'florin.zamfir', 'staff', security),
  person(31, 'Sorin Petrache', 'sorin.petrache', 'volunteer', security),
  person(32, 'Ilinca Voicu', 'ilinca.voicu', 'volunteer', security),
  // Cleanup & Recycling (new team)
  person(33, 'Oana Gheorghe', 'oana.gheorghe', 'lead', cleanup),
  person(34, 'Dan Costache', 'dan.costache', 'staff', cleanup),
  person(35, 'Sabina Rusu', 'sabina.rusu', 'volunteer', cleanup),
  person(36, 'Matei Tănase', 'matei.tanase', 'volunteer', cleanup),
  // Sellers, one per brand stand (Fizzwave is seller@redirect.demo)
  person(37, 'Roxana Mitrea', 'roxana.glowza', 'seller', null),
  person(38, 'Ovidiu Pană', 'ovidiu.saltline', 'seller', null),
  person(39, 'Carla Dima', 'carla.wavecraft', 'seller', null),
];

/** Which seller runs which brand's stands (activations.ts). */
export const SELLER_BY_BRAND: Record<string, string> = {
  Fizzwave: USER_IDS.seller,
  Glowza: crewId(37),
  Saltline: crewId(38),
  Wavecraft: crewId(39),
};

type PlannedShift = { n: number; team: string; post: string; title: string; from: number; to: number };

// Day 1 afternoon (done), day 1 evening (now), day 1 night (next), day 2 (tomorrow).
const SHIFTS: PlannedShift[] = [
  { n: 7, team: entrance, post: POI_IDS.postNorthGate, title: 'North Entrance – afternoon', from: -6 * HOUR, to: -2 * HOUR },
  { n: 8, team: entrance, post: POI_IDS.entranceWest, title: 'West Entrance – afternoon', from: -6 * HOUR, to: -1 * HOUR },
  { n: 9, team: stageCrew, post: POI_IDS.stageSunrise, title: 'Sunrise Stage changeover', from: -6 * HOUR, to: -2 * HOUR },
  { n: 10, team: infoWater, post: POI_IDS.water1, title: 'Water point 1 – afternoon', from: -6 * HOUR, to: -2 * HOUR },
  { n: 11, team: medical, post: POI_IDS.medicMain, title: 'Medic tent – afternoon', from: -6 * HOUR, to: -2 * HOUR },
  { n: 12, team: security, post: POI_IDS.exitBeach, title: 'Beach perimeter patrol', from: -6 * HOUR, to: -1 * HOUR },

  { n: 13, team: entrance, post: POI_IDS.entranceWest, title: 'West Entrance – evening', from: -1 * HOUR, to: 4 * HOUR },
  { n: 14, team: stageCrew, post: POI_IDS.stagePalm, title: 'Palm Stage crew', from: -2 * HOUR, to: 3 * HOUR },
  { n: 15, team: infoWater, post: POI_IDS.water2, title: 'Water point 2 – evening', from: -1.5 * HOUR, to: 3 * HOUR },
  { n: 16, team: medical, post: POI_IDS.medicBeach, title: 'Beach medic point', from: -2 * HOUR, to: 4 * HOUR },
  { n: 17, team: security, post: POI_IDS.exitEast, title: 'Exit B gate & patrol', from: -1 * HOUR, to: 4 * HOUR },
  { n: 18, team: security, post: POI_IDS.stageMain, title: 'Main Stage pit security', from: -2 * HOUR, to: 3 * HOUR },
  { n: 19, team: cleanup, post: POI_IDS.foodBurger, title: 'Food court bins round', from: -1 * HOUR, to: 3 * HOUR },

  { n: 20, team: security, post: POI_IDS.exitBeach, title: 'Beach exit – closing', from: 3 * HOUR, to: 8 * HOUR },
  { n: 21, team: cleanup, post: POI_IDS.wcNorth, title: 'Night toilets & bins', from: 4 * HOUR, to: 8 * HOUR },
  { n: 22, team: medical, post: POI_IDS.medicCamping, title: 'Camping medic – night', from: 4 * HOUR, to: 10 * HOUR },
  { n: 23, team: infoWater, post: POI_IDS.info, title: 'Info Point – night', from: 3 * HOUR, to: 7 * HOUR },

  { n: 24, team: entrance, post: POI_IDS.postNorthGate, title: 'North Entrance – day 2 opening', from: 18 * HOUR, to: 23 * HOUR },
  { n: 25, team: entrance, post: POI_IDS.entranceWest, title: 'West Entrance – day 2', from: 18 * HOUR, to: 23 * HOUR },
  { n: 26, team: stageCrew, post: POI_IDS.postBarrier, title: 'Main Stage barrier – day 2', from: 20 * HOUR, to: 26 * HOUR },
  { n: 27, team: stageCrew, post: POI_IDS.stageDome, title: 'Dome stage – day 2', from: 21 * HOUR, to: 27 * HOUR },
  { n: 28, team: infoWater, post: POI_IDS.postInfo, title: 'Info & water – day 2', from: 18 * HOUR, to: 24 * HOUR },
  { n: 29, team: medical, post: POI_IDS.postLifeguard, title: 'Lifeguard & first aid – day 2', from: 18 * HOUR, to: 26 * HOUR },
  { n: 30, team: security, post: POI_IDS.exitNorth, title: 'Exit A – day 2 closing', from: 24 * HOUR, to: 30 * HOUR },
  { n: 31, team: security, post: POI_IDS.stageMain, title: 'Main Stage pit – day 2', from: 21 * HOUR, to: 27 * HOUR },
  { n: 32, team: cleanup, post: POI_IDS.foodTacos, title: 'Food court bins – day 2', from: 20 * HOUR, to: 26 * HOUR },
  { n: 33, team: cleanup, post: POI_IDS.wcCamping, title: 'Camping clean round – day 2', from: 18 * HOUR, to: 22 * HOUR },
];

export function buildRosterShifts(now: number): Shift[] {
  return SHIFTS.map((s) => ({
    id: shiftId(s.n),
    event_id,
    team_id: s.team,
    post_poi_id: s.post,
    title: s.title,
    starts_at: at(now, s.from),
    ends_at: at(now, s.to),
  }));
}

/**
 * Who works which shift. `late`: minutes after the shift start they checked in
 * (negative = early, null = not checked in). Finished shifts also get a check-out.
 */
const ASSIGNMENTS: { n: number; user: string; late: number | null }[] = [
  // Day 1 afternoon (done): mostly on time, a few late, one no-show.
  { n: 7, user: USER_IDS.bianca, late: -5 },
  { n: 7, user: crewId(15), late: 12 },
  { n: 7, user: crewId(16), late: 2 },
  { n: 8, user: crewId(14), late: -10 },
  { n: 8, user: crewId(17), late: null },
  { n: 9, user: crewId(19), late: 0 },
  { n: 9, user: crewId(20), late: 25 },
  { n: 10, user: crewId(23), late: 4 },
  { n: 10, user: crewId(24), late: 40 },
  { n: 11, user: crewId(25), late: -15 },
  { n: 11, user: crewId(26), late: 3 },
  { n: 12, user: crewId(31), late: 8 },
  { n: 12, user: crewId(29), late: -2 },
  // Day 1 evening (now): on time, late and not here yet.
  { n: 13, user: crewId(14), late: 1 },
  { n: 13, user: crewId(16), late: 18 },
  { n: 13, user: crewId(17), late: null },
  { n: 14, user: crewId(18), late: -8 },
  { n: 14, user: crewId(21), late: 35 },
  { n: 14, user: crewId(19), late: null },
  { n: 15, user: crewId(22), late: 0 },
  { n: 15, user: crewId(24), late: 7 },
  { n: 16, user: crewId(25), late: -3 },
  { n: 16, user: crewId(27), late: 15 },
  { n: 17, user: crewId(29), late: 2 },
  { n: 17, user: crewId(31), late: null },
  { n: 18, user: crewId(28), late: -12 },
  { n: 18, user: crewId(30), late: 22 },
  { n: 18, user: crewId(32), late: 5 },
  { n: 19, user: crewId(34), late: 4 },
  { n: 19, user: crewId(35), late: 28 },
  // Day 1 night and day 2: assigned, not started yet.
  { n: 20, user: crewId(30), late: null },
  { n: 20, user: crewId(32), late: null },
  { n: 21, user: crewId(33), late: null },
  { n: 21, user: crewId(36), late: null },
  { n: 22, user: crewId(26), late: null },
  { n: 22, user: USER_IDS.tudor, late: null },
  { n: 23, user: crewId(23), late: null },
  { n: 23, user: USER_IDS.radu, late: null },
  { n: 24, user: USER_IDS.lead, late: null },
  { n: 24, user: USER_IDS.volunteer, late: null },
  { n: 24, user: crewId(15), late: null },
  { n: 25, user: USER_IDS.staff, late: null },
  { n: 25, user: crewId(16), late: null },
  { n: 25, user: USER_IDS.bianca, late: null },
  { n: 26, user: USER_IDS.elena, late: null },
  { n: 26, user: crewId(20), late: null },
  { n: 26, user: USER_IDS.vlad, late: null },
  { n: 27, user: crewId(18), late: null },
  { n: 27, user: crewId(21), late: null },
  { n: 28, user: USER_IDS.sara, late: null },
  { n: 28, user: crewId(22), late: null },
  { n: 28, user: USER_IDS.paul, late: null },
  { n: 29, user: USER_IDS.irina, late: null },
  { n: 29, user: crewId(27), late: null },
  { n: 30, user: crewId(29), late: null },
  { n: 30, user: crewId(31), late: null },
  { n: 31, user: crewId(28), late: null },
  { n: 31, user: crewId(30), late: null },
  { n: 32, user: crewId(34), late: null },
  { n: 32, user: crewId(35), late: null },
  { n: 33, user: crewId(36), late: null },
  { n: 33, user: crewId(33), late: null },
];

export function buildRosterAssignments(now: number): ShiftAssignment[] {
  const byN = new Map(SHIFTS.map((s) => [s.n, s]));
  return ASSIGNMENTS.map(({ n, user, late }) => {
    const s = byN.get(n)!;
    const done = s.to <= 0;
    return {
      shift_id: shiftId(n),
      user_id: user,
      checked_in_at: late === null ? null : at(now, s.from + late * MIN),
      // Finished shifts: checked out a few minutes after the end.
      checked_out_at: late !== null && done ? at(now, s.to + ((n * 7) % 11) * MIN) : null,
    };
  });
}

export function buildRosterTasks(now: number): Task[] {
  const t = (
    n: number, title: string, team_id: string, assignee_id: string | null, shiftN: number | null,
    status: Task['status'], priority: Task['priority'], poi_id: string | null = null,
    description: string | null = null, dueIn: number | null = null,
  ): Task => ({
    id: taskId(n), event_id, shift_id: shiftN === null ? null : shiftId(shiftN), team_id, assignee_id, title, description, poi_id, status, priority,
    due_at: dueIn === null ? null : at(now, dueIn),
  });
  return [
    // Day 1 afternoon (done)
    t(9, 'Open the North Entrance lanes', entrance, crewId(16), 7, 'done', 'high', POI_IDS.postNorthGate),
    t(10, 'Scan tickets at West Entrance', entrance, crewId(14), 8, 'done', 'high', POI_IDS.entranceWest),
    t(11, 'Strike the Sunrise Stage set after Andrei Solar', stageCrew, crewId(20), 9, 'done', 'normal', POI_IDS.stageSunrise),
    t(12, 'Refill the water point 1 tanks', infoWater, crewId(24), 10, 'done', 'normal', POI_IDS.water1),
    t(13, 'Check the medic tent stock (bandages, saline, ice)', medical, crewId(25), 11, 'done', 'high', POI_IDS.medicMain),
    t(14, 'Walk the beach fence and report gaps', security, crewId(31), 12, 'done', 'normal', POI_IDS.exitBeach),
    // Day 1 evening (now)
    t(15, 'Bag checks at West Entrance', entrance, crewId(14), 13, 'in_progress', 'high', POI_IDS.entranceWest, 'No glass, no aerosols. Bins for confiscated items are left of the lane.'),
    t(16, 'Hand out ear plugs at West Entrance', entrance, crewId(17), 13, 'todo', 'low', POI_IDS.entranceWest),
    t(17, 'Changeover on Palm Stage before Tudor Vânt', stageCrew, crewId(18), 14, 'in_progress', 'high', POI_IDS.stagePalm, null, 50 * MIN),
    t(18, 'Tape the Palm Stage cables', stageCrew, crewId(21), 14, 'todo', 'normal', POI_IDS.stagePalm, null, 30 * MIN),
    t(19, 'Swap the empty cups at water point 2', infoWater, crewId(24), 15, 'todo', 'normal', POI_IDS.water2, null, 40 * MIN),
    t(20, 'Count water bottles left for the night', infoWater, crewId(22), 15, 'in_progress', 'low', POI_IDS.water2),
    t(21, 'Check on the heat-stroke patient at the beach point', medical, crewId(25), 16, 'in_progress', 'high', POI_IDS.medicBeach),
    t(22, 'Restock sunscreen at the beach medic point', medical, crewId(27), 16, 'todo', 'normal', POI_IDS.medicBeach),
    t(23, 'Keep the Exit B lane clear', security, crewId(29), 17, 'in_progress', 'normal', POI_IDS.exitEast),
    t(24, 'Crowd watch at the Main Stage pit during Kairo Blaze', security, crewId(28), 18, 'todo', 'high', POI_IDS.stageMain, 'Two people on the barrier at all times. Radio Medical for any faint.', 45 * MIN),
    t(25, 'Hand out water in the pit', security, crewId(32), 18, 'todo', 'normal', POI_IDS.stageMain),
    t(26, 'Empty the food court bins', cleanup, crewId(35), 19, 'in_progress', 'high', POI_IDS.foodBurger, null, 20 * MIN),
    t(27, 'Sort recycling at the food court', cleanup, crewId(34), 19, 'todo', 'normal', POI_IDS.foodBurger),
    // Day 1 night (next)
    t(28, 'Close the beach exit after the last set', security, crewId(30), 20, 'todo', 'normal', POI_IDS.exitBeach, null, 7 * HOUR),
    t(29, 'Clean the North toilets at 02:00', cleanup, crewId(36), 21, 'todo', 'normal', POI_IDS.wcNorth, null, 6 * HOUR),
    t(30, 'Night round of the camping tents', medical, crewId(26), 22, 'todo', 'normal', POI_IDS.medicCamping),
    t(31, 'Collect lost & found for the night shift', infoWater, crewId(23), 23, 'todo', 'low', POI_IDS.info),
    // Day 2
    t(32, 'Set up the day 2 wristband colours', entrance, USER_IDS.lead, 24, 'todo', 'high', POI_IDS.postNorthGate, 'Day 2 wristbands are orange. Old ones are not valid after 10:00.', 18 * HOUR),
    t(33, 'Brief the day 2 entrance volunteers', entrance, USER_IDS.lead, 24, 'todo', 'normal', POI_IDS.postNorthGate, null, 18 * HOUR),
    t(34, 'Check the barrier bolts before doors', stageCrew, USER_IDS.elena, 26, 'todo', 'high', POI_IDS.postBarrier, null, 20 * HOUR),
    t(35, 'Build the Dome stage DJ booth', stageCrew, crewId(18), 27, 'todo', 'normal', POI_IDS.stageDome),
    t(36, 'Print the day 2 timetable for the Info Point', infoWater, crewId(22), 28, 'todo', 'low', POI_IDS.postInfo),
    t(37, 'Lifeguard tower radio check', medical, USER_IDS.irina, 29, 'todo', 'normal', POI_IDS.postLifeguard, null, 18 * HOUR),
    t(38, 'Plan the day 2 exit flow with the gate staff', security, crewId(28), 31, 'todo', 'high', POI_IDS.stageMain),
    t(39, 'Restock bin bags at the food court', cleanup, crewId(34), 32, 'todo', 'normal', POI_IDS.foodTacos),
    t(40, 'Morning clean round of the camping area', cleanup, crewId(33), 33, 'todo', 'normal', POI_IDS.wcCamping, null, 19 * HOUR),
    // Not assigned yet, for the leads to hand out
    t(41, 'Fix the broken light at the camping toilets', cleanup, null, null, 'todo', 'normal', POI_IDS.wcCamping),
    t(42, 'Find two more people for the day 2 pit', security, null, null, 'todo', 'high', POI_IDS.stageMain),
  ];
}
