import { isNow, type Shift, type ShiftAssignment } from '@redirect/shared';

export type PostCoverage = 'covered' | 'partial' | 'uncovered' | 'idle';

export const COVERAGE_META: Record<PostCoverage, { label: string; color: string }> = {
  covered: { label: 'Covered', color: '#39FF14' },
  partial: { label: 'Partly covered', color: '#FFC53D' },
  uncovered: { label: 'Nobody checked in', color: '#FF5A6E' },
  idle: { label: 'No shift now', color: '#A08FD6' },
};

const RANK: Record<PostCoverage, number> = { covered: 3, partial: 2, uncovered: 1, idle: 0 };

/** On site = checked in and not checked out yet. */
export function isOnSite(a: ShiftAssignment): boolean {
  return !!a.checked_in_at && !a.checked_out_at;
}

/**
 * Coverage of each post right now: did everyone assigned to a current shift there check in?
 * Posts without a shift now are missing from the map (treat them as 'idle').
 */
export function coverageByPost(shifts: Shift[], assignments: ShiftAssignment[], now = Date.now()): Map<string, PostCoverage> {
  const result = new Map<string, PostCoverage>();
  for (const s of shifts) {
    if (!s.post_poi_id || !isNow(s, now)) continue;
    const people = assignments.filter((a) => a.shift_id === s.id);
    const onSite = people.filter(isOnSite).length;
    const state: PostCoverage = onSite === 0 ? 'uncovered' : onSite < people.length ? 'partial' : 'covered';
    const prev = result.get(s.post_poi_id);
    // A post with several shifts right now counts as its best-covered shift.
    if (!prev || RANK[state] > RANK[prev]) result.set(s.post_poi_id, state);
  }
  return result;
}
