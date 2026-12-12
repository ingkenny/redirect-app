import { differenceInMinutes, formatDistanceStrict } from 'date-fns';

/** "just now", "5 min ago", "2 hours ago". */
export function relativeTime(iso: string, now: number): string {
  const date = new Date(iso);
  const min = differenceInMinutes(now, date);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  return formatDistanceStrict(date, now, { addSuffix: true });
}
