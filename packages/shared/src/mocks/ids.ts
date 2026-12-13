// Fixed ids for the demo festival "Echo Fields 2026".
// supabase/seed.sql uses EXACTLY the same literals, so mock mode and the real
// backend return the same objects. Pattern: 00000000-0000-4000-8GGG-NNNNNNNNNNNN
// where GGG is the entity group and N the item number.

export const DEMO_EVENT_SLUG = 'echo-fields-2026';
export const DEMO_PASSWORD = 'echofields2026';

const id = (group: string, n: number) => `00000000-0000-4000-8${group}-${String(n).padStart(12, '0')}`;

export const EVENT_ID = id('001', 1);

export const USER_IDS = {
  organizer: id('002', 1),
  lead: id('002', 2),
  staff: id('002', 3),
  volunteer: id('002', 4),
  // crew without a demo login
  elena: id('002', 5),
  vlad: id('002', 6),
  sara: id('002', 7),
  radu: id('002', 8),
  irina: id('002', 9),
  tudor: id('002', 10),
  bianca: id('002', 11),
  paul: id('002', 12),
  /** seller@redirect.demo, runs the Fizzwave stand */
  seller: id('002', 13),
} as const;

export const TEAM_IDS = {
  entrance: id('003', 1),
  stageCrew: id('003', 2),
  infoWater: id('003', 3),
  medical: id('003', 4),
  security: id('003', 5),
  cleanup: id('003', 6),
} as const;

export const ZONE_IDS = {
  main: id('004', 1),
  palm: id('004', 2),
  sunrise: id('004', 3),
  food: id('004', 4),
  brands: id('004', 5),
  dome: id('004', 6),
  camping: id('004', 7),
} as const;

export const POI_IDS = {
  stageMain: id('005', 1),
  stageSunrise: id('005', 2),
  stagePalm: id('005', 3),
  foodBurger: id('005', 4),
  foodTacos: id('005', 5),
  foodPizza: id('005', 6),
  wcNorth: id('005', 7),
  wcBeach: id('005', 8),
  wcPalm: id('005', 9),
  water1: id('005', 10),
  water2: id('005', 11),
  medicMain: id('005', 12),
  medicBeach: id('005', 13),
  info: id('005', 14),
  entranceNorth: id('005', 15),
  entranceWest: id('005', 16),
  exitNorth: id('005', 17),
  exitEast: id('005', 18),
  exitBeach: id('005', 19),
  actGlowza: id('005', 20),
  actSaltline: id('005', 21),
  actFizz: id('005', 22),
  actWavecraft: id('005', 23),
  postNorthGate: id('005', 24),
  postBarrier: id('005', 25),
  postLifeguard: id('005', 26),
  postInfo: id('005', 27),
  stageDome: id('005', 28),
  wcCamping: id('005', 29),
  water3: id('005', 30),
  medicCamping: id('005', 31),
  trainStation: id('005', 32),
  shuttleStop: id('005', 33),
} as const;

export const SHIFT_IDS = {
  northGate: id('006', 1),
  exitNorth: id('006', 2),
  barrier: id('006', 3),
  infoWater: id('006', 4),
  lifeguard: id('006', 5),
  northGateLate: id('006', 6),
} as const;

/** Extra crew (crew-roster.ts), numbered from 14 so they never collide with USER_IDS. */
export const crewId = (n: number) => id('002', n);
/** Extra shifts (crew-roster.ts), numbered from 7. */
export const shiftId = (n: number) => id('006', n);

export const taskId = (n: number) => id('007', n);
export const alertId = (n: number) => id('008', n);
export const incidentId = (n: number) => id('009', n);
export const artistId = (n: number) => id('010', n);
export const performanceId = (n: number) => id('011', n);
export const activationId = (n: number) => id('012', n);
export const infoPageId = (n: number) => id('013', n);
export const contactId = (n: number) => id('014', n);

export const CLEANUP_ZONE_IDS = {
  main: id('015', 1),
  palm: id('015', 2),
  sunrise: id('015', 3),
  food: id('015', 4),
  brands: id('015', 5),
  dome: id('015', 6),
  camping: id('015', 7),
  // setup zones (kind 'setup')
  setupMain: id('015', 8),
  setupFood: id('015', 9),
  setupBrands: id('015', 10),
  setupCamping: id('015', 11),
} as const;

export const cleanupAssignmentId = (n: number) => id('016', n);
export const momentId = (n: number) => id('017', n);
export const recapId = (n: number) => id('018', n);
export const SHUTTLE_LINE_IDS = {
  costinesti: id('019', 1),
  constanta: id('019', 2),
  olimp: id('019', 3),
} as const;
export const departureId = (n: number) => id('020', n);
export const offerId = (n: number) => id('021', n);
export const offerClaimId = (n: number) => id('022', n);

/** Ids created at runtime in mock mode (not in the seed). */
export function newMockId(): string {
  const hex = () => Math.floor(Math.random() * 16).toString(16);
  const part = (n: number) => Array.from({ length: n }, hex).join('');
  return `${part(8)}-${part(4)}-4${part(3)}-a${part(3)}-${part(12)}`;
}
