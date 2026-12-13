import { isNow, type Shift, type ShiftAssignment } from '@redirect/shared';
import type { Tone } from './format';

/** Checking in up to this many minutes after the shift starts still counts as on time. */
export const GRACE_MIN = 5;

export type CheckinStatus = 'missing' | 'late' | 'on_time' | 'upcoming' | 'no_show';

export const CHECKIN_META: Record<CheckinStatus, { label: string; tone: Tone; rank: number }> = {
  missing: { label: 'Not checked in', tone: 'bad', rank: 0 },
  late: { label: 'Late', tone: 'warn', rank: 1 },
  on_time: { label: 'On time', tone: 'ok', rank: 2 },
  upcoming: { label: 'Upcoming', tone: 'neutral', rank: 3 },
  no_show: { label: 'No-show', tone: 'bad', rank: 4 },
};

export type CheckinRow = {
  key: string;
  userId: string;
  shift: Shift;
  checkedInAt: string | null;
  checkedOutAt: string | null;
  /** Minutes between the shift start and the check-in (negative = early). Null if not checked in. */
  delayMin: number | null;
  status: CheckinStatus;
  live: boolean;
};

const MIN = 60_000;

/** One row per person per shift: did they check in, and how late compared with the shift start. */
export function checkinRows(shifts: Shift[], assignments: ShiftAssignment[], now = Date.now()): CheckinRow[] {
  const shiftById = new Map(shifts.map((s) => [s.id, s]));
  const rows: CheckinRow[] = [];
  for (const a of assignments) {
    const shift = shiftById.get(a.shift_id);
    if (!shift) continue;
    const start = new Date(shift.starts_at).getTime();
    const end = new Date(shift.ends_at).getTime();
    const delayMin = a.checked_in_at ? Math.round((new Date(a.checked_in_at).getTime() - start) / MIN) : null;
    const status: CheckinStatus =
      delayMin !== null ? (delayMin > GRACE_MIN ? 'late' : 'on_time') : now < start ? 'upcoming' : now < end ? 'missing' : 'no_show';
    rows.push({
      key: `${a.shift_id}:${a.user_id}`,
      userId: a.user_id,
      shift,
      checkedInAt: a.checked_in_at,
      checkedOutAt: a.checked_out_at,
      delayMin,
      status,
      live: isNow(shift, now),
    });
  }
  return rows.sort(
    (x, y) =>
      CHECKIN_META[x.status].rank - CHECKIN_META[y.status].rank ||
      (y.delayMin ?? 0) - (x.delayMin ?? 0) ||
      x.shift.starts_at.localeCompare(y.shift.starts_at),
  );
}

/** "12 min", "1 h 05 min". */
export function formatMinutes(min: number): string {
  const m = Math.abs(min);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`;
}

/** Human delay for a checked-in row: "18 min late", "On time", "4 min early". */
export function delayLabel(delayMin: number): string {
  if (delayMin > GRACE_MIN) return `${formatMinutes(delayMin)} late`;
  if (delayMin < 0) return `${formatMinutes(delayMin)} early`;
  return delayMin === 0 ? 'Right on time' : `${delayMin} min after start`;
}
