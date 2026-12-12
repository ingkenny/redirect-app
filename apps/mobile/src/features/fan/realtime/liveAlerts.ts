import type { Alert } from '@redirect/shared';

// Alerts that arrived live (to highlight them). Written by FanRealtime, read by usePublicAlerts.
let live: Alert[] = [];
const listeners = new Set<() => void>();

export const getLiveAlerts = () => live;
export const subscribeLiveAlerts = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));
export function pushLiveAlert(a: Alert) {
  live = [a, ...live.filter((x) => x.id !== a.id)];
  listeners.forEach((l) => l());
}
