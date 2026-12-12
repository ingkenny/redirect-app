import { format } from 'date-fns';
import type { Performance } from '@redirect/shared';
import { festivalDay } from './hooks/useLineup';
import type { DayTab } from './components/DayTabs';

/** Festival days present in the lineup, as DayTabs ("Day 1" / "Fri 11 Dec"). */
export function lineupDays(performances: Performance[]): DayTab[] {
  const keys = [...new Set(performances.map((p) => festivalDay(p.starts_at)))].sort();
  return keys.map((key, i) => ({ key, label: `Day ${i + 1}`, sublabel: format(new Date(`${key}T12:00:00`), 'EEE d MMM') }));
}

/** Today's festival day if it is in the list, else the first one. */
export function defaultDay(days: DayTab[], now: number): string {
  const today = festivalDay(new Date(now).toISOString());
  return days.find((d) => d.key === today)?.key ?? days[0]?.key ?? today;
}
