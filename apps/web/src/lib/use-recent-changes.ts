'use client';
import { useEffect, useRef, useState } from 'react';

export type RecentChange = { dir: 'up' | 'down'; delta: number };

/**
 * Which items changed value in the last `holdMs`, and in which direction, so the UI can
 * flash them. The first load is not a change. Values are numbers (a level index, minutes…).
 */
export function useRecentChanges<T>(
  items: T[] | undefined,
  keyOf: (item: T) => string,
  valueOf: (item: T) => number,
  holdMs = 4_000,
): Map<string, RecentChange> {
  const prev = useRef<Map<string, number> | null>(null);
  const [changes, setChanges] = useState<Map<string, RecentChange & { at: number }>>(new Map());

  useEffect(() => {
    if (!items) return;
    const next = new Map(items.map((i) => [keyOf(i), valueOf(i)]));
    if (prev.current) {
      const fresh: [string, RecentChange & { at: number }][] = [];
      for (const [k, v] of next) {
        const before = prev.current.get(k);
        if (before !== undefined && before !== v) fresh.push([k, { dir: v > before ? 'up' : 'down', delta: v - before, at: Date.now() }]);
      }
      if (fresh.length) setChanges((m) => new Map([...m, ...fresh]));
    }
    prev.current = next;
    // keyOf / valueOf are inline lambdas; the items are what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  // Drop each flash once it is older than holdMs.
  useEffect(() => {
    if (!changes.size) return;
    const oldest = Math.min(...[...changes.values()].map((c) => c.at));
    const t = setTimeout(
      () => setChanges((m) => new Map([...m].filter(([, c]) => Date.now() - c.at < holdMs))),
      Math.max(50, oldest + holdMs - Date.now()),
    );
    return () => clearTimeout(t);
  }, [changes, holdMs]);

  return changes;
}
