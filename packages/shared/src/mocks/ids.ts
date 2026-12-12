// Fixed ids for the demo festival "Echo Fields 2026".
// supabase/seed.sql uses EXACTLY the same literals, so mock mode and the real
// backend return the same objects. Pattern: 00000000-0000-4000-8GGG-NNNNNNNNNNNN
// where GGG is the entity group and N the item number.

export const DEMO_EVENT_SLUG = 'echo-fields-2026';
export const DEMO_PASSWORD = 'echofields2026';

export const EVENT_ID = '00000000-0000-4000-8001-000000000001';

export const USER_IDS = {
  organizer: '00000000-0000-4000-8002-000000000001',
  lead: '00000000-0000-4000-8002-000000000002',
  staff: '00000000-0000-4000-8002-000000000003',
  volunteer: '00000000-0000-4000-8002-000000000004',
} as const;

export const TEAM_IDS = {
  entrance: '00000000-0000-4000-8003-000000000001',
  stageCrew: '00000000-0000-4000-8003-000000000002',
  infoWater: '00000000-0000-4000-8003-000000000003',
  medical: '00000000-0000-4000-8003-000000000004',
} as const;
