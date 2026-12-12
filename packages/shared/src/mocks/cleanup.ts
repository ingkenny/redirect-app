import type { ChecklistItem, CleanupAssignment, CleanupZone } from '../types/domain';
import { CLEANUP_ZONE_IDS, EVENT_ID, USER_IDS, ZONE_IDS, cleanupAssignmentId } from './ids';

const MIN = 60 * 1000;

export const MOCK_CHECKLIST: ChecklistItem[] = [
  { id: 'trash', label: 'Pick up all trash' },
  { id: 'recyclables', label: 'Sort recyclables (plastic, cans, glass)' },
  { id: 'lost_found', label: 'Bring lost items to the Info Point' },
  { id: 'equipment', label: 'Stack barriers and return equipment' },
];

const placeholderPhoto = (label: string) => `https://placehold.co/800x600/png?text=${encodeURIComponent(label)}`;

export const MOCK_SETUP_CHECKLIST: ChecklistItem[] = [
  { id: 'barriers', label: 'Set up crowd barriers' },
  { id: 'signage', label: 'Put up signs and maps' },
  { id: 'bins', label: 'Place bins and recycling points' },
  { id: 'power', label: 'Check lights and power' },
];

export function buildMockCleanupZones(): CleanupZone[] {
  const c = (
    id: string, zone_id: string, required_volunteers: number, status: CleanupZone['status'], kind: CleanupZone['kind'] = 'cleanup',
  ): CleanupZone => ({
    id, event_id: EVENT_ID, zone_id, kind, required_volunteers,
    checklist: kind === 'setup' ? MOCK_SETUP_CHECKLIST : MOCK_CHECKLIST, status, verified_by: null, ai_plan: null,
  });
  return [
    c(CLEANUP_ZONE_IDS.main, ZONE_IDS.main, 4, 'in_progress'),
    c(CLEANUP_ZONE_IDS.palm, ZONE_IDS.palm, 2, 'done'),
    c(CLEANUP_ZONE_IDS.sunrise, ZONE_IDS.sunrise, 3, 'todo'),
    c(CLEANUP_ZONE_IDS.food, ZONE_IDS.food, 2, 'todo'),
    c(CLEANUP_ZONE_IDS.brands, ZONE_IDS.brands, 1, 'todo'),
    c(CLEANUP_ZONE_IDS.dome, ZONE_IDS.dome, 1, 'todo'),
    c(CLEANUP_ZONE_IDS.camping, ZONE_IDS.camping, 3, 'todo'),
    c(CLEANUP_ZONE_IDS.setupMain, ZONE_IDS.main, 4, 'in_progress', 'setup'),
    c(CLEANUP_ZONE_IDS.setupFood, ZONE_IDS.food, 2, 'done', 'setup'),
    c(CLEANUP_ZONE_IDS.setupBrands, ZONE_IDS.brands, 2, 'todo', 'setup'),
    c(CLEANUP_ZONE_IDS.setupCamping, ZONE_IDS.camping, 1, 'todo', 'setup'),
  ];
}

export function buildMockCleanupAssignments(now: number): CleanupAssignment[] {
  const none = { trash: false, recyclables: false, lost_found: false, equipment: false };
  const noneSetup = { barriers: false, signage: false, bins: false, power: false };
  return [
    {
      // The volunteer demo account: starts from scratch on the Food Court.
      id: cleanupAssignmentId(1), cleanup_zone_id: CLEANUP_ZONE_IDS.food, user_id: USER_IDS.volunteer,
      checklist_state: none, before_photo_path: null, after_photo_path: null,
      before_photo_url: null, after_photo_url: null, status: 'todo', done_at: null,
    },
    {
      id: cleanupAssignmentId(2), cleanup_zone_id: CLEANUP_ZONE_IDS.main, user_id: USER_IDS.bianca,
      checklist_state: { ...none, trash: true, recyclables: true },
      before_photo_path: 'mock/main-before.png', after_photo_path: null,
      before_photo_url: placeholderPhoto('Main Field – before'), after_photo_url: null,
      status: 'in_progress', done_at: null,
    },
    {
      id: cleanupAssignmentId(3), cleanup_zone_id: CLEANUP_ZONE_IDS.palm, user_id: USER_IDS.paul,
      checklist_state: { trash: true, recyclables: true, lost_found: true, equipment: true },
      before_photo_path: 'mock/palm-before.png', after_photo_path: 'mock/palm-after.png',
      before_photo_url: placeholderPhoto('Palm Garden – before'), after_photo_url: placeholderPhoto('Palm Garden – after'),
      status: 'done', done_at: new Date(now - 15 * MIN).toISOString(),
    },
    // Setup zones.
    {
      // The volunteer demo account: sets up Brand Alley from scratch.
      id: cleanupAssignmentId(5), cleanup_zone_id: CLEANUP_ZONE_IDS.setupBrands, user_id: USER_IDS.volunteer,
      checklist_state: noneSetup, before_photo_path: null, after_photo_path: null,
      before_photo_url: null, after_photo_url: null, status: 'todo', done_at: null,
    },
    {
      id: cleanupAssignmentId(6), cleanup_zone_id: CLEANUP_ZONE_IDS.setupMain, user_id: USER_IDS.vlad,
      checklist_state: { ...noneSetup, barriers: true }, before_photo_path: 'mock/setup-main-before.png', after_photo_path: null,
      before_photo_url: placeholderPhoto('Main Field – setup before'), after_photo_url: null,
      status: 'in_progress', done_at: null,
    },
    {
      id: cleanupAssignmentId(7), cleanup_zone_id: CLEANUP_ZONE_IDS.setupFood, user_id: USER_IDS.radu,
      checklist_state: { barriers: true, signage: true, bins: true, power: true },
      before_photo_path: null, after_photo_path: 'mock/setup-food-after.png',
      before_photo_url: null, after_photo_url: placeholderPhoto('Food Court – ready'),
      status: 'done', done_at: new Date(now - 40 * MIN).toISOString(),
    },
    {
      id: cleanupAssignmentId(4), cleanup_zone_id: CLEANUP_ZONE_IDS.sunrise, user_id: USER_IDS.vlad,
      checklist_state: none, before_photo_path: null, after_photo_path: null,
      before_photo_url: null, after_photo_url: null, status: 'todo', done_at: null,
    },
  ];
}

export { placeholderPhoto };
