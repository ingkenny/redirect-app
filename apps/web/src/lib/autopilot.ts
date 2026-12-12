'use client';
// On/off switch and last-run time of the crowd autopilot, shared by every component and tab.
import { useSyncExternalStore } from 'react';

const keyFor = (eventId: string) => `redirect.autopilot.${eventId}`;
const listeners = new Set<() => void>();
const lastRun = new Map<string, number>();

function emit() {
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab flipped the switch.
  const onStorage = (e: StorageEvent) => e.key?.startsWith('redirect.autopilot.') && listener();
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

/** On by default: the estimates are what keeps the map and the queues moving. */
export function isAutopilotOn(eventId: string): boolean {
  if (typeof localStorage === 'undefined') return false;
  return localStorage.getItem(keyFor(eventId)) !== 'off';
}

export function setAutopilot(eventId: string, on: boolean) {
  localStorage.setItem(keyFor(eventId), on ? 'on' : 'off');
  emit();
}

export function markAutopilotRun(eventId: string) {
  lastRun.set(eventId, Date.now());
  emit();
}

export function useAutopilot(eventId: string): { on: boolean; lastRun: number | null } {
  const on = useSyncExternalStore(subscribe, () => isAutopilotOn(eventId), () => false);
  const last = useSyncExternalStore(subscribe, () => lastRun.get(eventId) ?? null, () => null);
  return { on, lastRun: last };
}

// ---------- One tab at a time ----------
// Several dashboards may be open (laptop + projector); only one of them writes estimates.

const TAB_ID = Math.random().toString(36).slice(2);
const LOCK_STALE_MS = 75_000;

/** True if this tab holds (or just took) the autopilot lock for the event. */
export function claimAutopilotLock(eventId: string): boolean {
  const key = `redirect.autopilot.lock.${eventId}`;
  try {
    const held = JSON.parse(localStorage.getItem(key) ?? 'null') as { id: string; at: number } | null;
    if (held && held.id !== TAB_ID && Date.now() - held.at < LOCK_STALE_MS) return false;
    localStorage.setItem(key, JSON.stringify({ id: TAB_ID, at: Date.now() }));
    return true;
  } catch {
    return true;
  }
}
