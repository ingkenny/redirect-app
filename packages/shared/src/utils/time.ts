export interface TimeRange {
  starts_at: string;
  ends_at: string;
}

const MINUTE = 60 * 1000;

const toMs = (iso: string) => new Date(iso).getTime();

/** true if `now` is inside [starts_at, ends_at). */
export function isNow(range: TimeRange, now: number = Date.now()): boolean {
  return toMs(range.starts_at) <= now && now < toMs(range.ends_at);
}

/** true if the two ranges share at least one minute (touching ends do not count). */
export function overlaps(a: TimeRange, b: TimeRange): boolean {
  return toMs(a.starts_at) < toMs(b.ends_at) && toMs(b.starts_at) < toMs(a.ends_at);
}

/** A range shifted by a delay, e.g. a delayed performance. */
export function withDelay<T extends TimeRange & { delay_min?: number }>(range: T): T {
  const delay = (range.delay_min ?? 0) * MINUTE;
  if (!delay) return range;
  return {
    ...range,
    starts_at: new Date(toMs(range.starts_at) + delay).toISOString(),
    ends_at: new Date(toMs(range.ends_at) + delay).toISOString(),
  };
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "21:30" in the device's local time. */
export function formatTime(iso: string): string {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** "21:30–22:45" in the device's local time. */
export function formatRange(range: TimeRange): string {
  return `${formatTime(range.starts_at)}–${formatTime(range.ends_at)}`;
}

/** Local calendar day of a timestamp, 'YYYY-MM-DD'. Used for line-up days and recaps. */
export function dayKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Whole minutes from now until `iso` (negative if in the past). */
export function minutesUntil(iso: string, now: number = Date.now()): number {
  return Math.round((toMs(iso) - now) / MINUTE);
}
