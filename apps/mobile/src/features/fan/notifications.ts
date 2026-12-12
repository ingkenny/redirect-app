import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { withDelay, type Alert, type Performance } from '@redirect/shared';

// Local notifications only (work in Expo Go, no remote push).
// TODO: switch ensurePermission to ensureNotificationPermission from lib/notifications.ts once Rares exports it.

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

// Tiny store for the "We'll remind you" confirmation (shown by ReminderToast).
let reminderHint = false;
let hintTimer: ReturnType<typeof setTimeout> | undefined;
const hintListeners = new Set<() => void>();
export const subscribeReminderHint = (l: () => void) => (hintListeners.add(l), () => void hintListeners.delete(l));
export const getReminderHint = () => reminderHint;
export function showReminderHint() {
  reminderHint = true;
  hintListeners.forEach((l) => l());
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => {
    reminderHint = false;
    hintListeners.forEach((l) => l());
  }, 3000);
}

const KEY = 'fan:reminders';
const LEAD_MS = 15 * 60 * 1000;
const CHANNEL = 'fan-alerts';
const pad = (n: number) => String(n).padStart(2, '0');

let channelReady = false;
async function ensureChannel() {
  if (Platform.OS !== 'android' || channelReady) return;
  channelReady = true;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Festival',
    importance: Notifications.AndroidImportance.HIGH,
  }).catch(() => {});
}

export async function ensurePermission(): Promise<boolean> {
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    return (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

async function readMap(): Promise<Record<string, string>> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export async function cancelSetReminder(perfId: string): Promise<void> {
  const map = await readMap();
  const id = map[perfId];
  if (!id) return;
  delete map[perfId];
  await AsyncStorage.setItem(KEY, JSON.stringify(map)).catch(() => {});
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
}

/** 15 min before the (delay-adjusted) start; fires in 5 s if the set starts sooner. */
export async function scheduleSetReminder(perf: Performance, artistName: string, stageName: string): Promise<void> {
  const startMs = new Date(withDelay(perf).starts_at).getTime();
  if (startMs <= Date.now()) return; // already started
  await cancelSetReminder(perf.id);
  await ensureChannel();
  const triggerMs = startMs - LEAD_MS;
  const start = new Date(startMs);
  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: `${artistName} in 15 min`,
        body: `${stageName} · ${pad(start.getHours())}:${pad(start.getMinutes())}`,
        data: { url: `/fan/lineup/${perf.artist_id}` },
      },
      trigger:
        triggerMs <= Date.now()
          ? { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: CHANNEL }
          : { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(triggerMs), channelId: CHANNEL },
    });
    const map = await readMap();
    map[perf.id] = id;
    await AsyncStorage.setItem(KEY, JSON.stringify(map)).catch(() => {});
  } catch {
    // scheduling is best effort
  }
}

export async function notifyAlert(alert: Alert): Promise<void> {
  try {
    const current = await Notifications.getPermissionsAsync();
    if (!current.granted) return;
    await ensureChannel();
    const critical = alert.priority === 'critical';
    await Notifications.scheduleNotificationAsync({
      content: {
        title: alert.title,
        body: alert.body,
        data: { url: '/fan/news' },
        ...(critical ? { priority: Notifications.AndroidNotificationPriority.MAX, sound: true } : {}),
      },
      trigger: null,
    });
  } catch {
    // best effort
  }
}
