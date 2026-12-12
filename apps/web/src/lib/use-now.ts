'use client';
import { useEffect, useState } from 'react';

/** Current time in ms, refreshed every `everyMs` (statuses like "live" or "next" depend on it). */
export function useNow(everyMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(t);
  }, [everyMs]);
  return now;
}
