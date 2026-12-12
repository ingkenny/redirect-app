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

// In-app banner fallback (used when permission is denied or scheduling fails) - shown by InAppBanner.
export type BannerContent = { title: string; body: string; url?: string; critical?: boolean };
let banner: (BannerContent & { key: number }) | null = null;
let bannerTimer: ReturnType<typeof setTimeout> | undefined;
const bannerListeners = new Set<() => void>();
export const subscribeBanner = (l: () => void) => (bannerListeners.add(l), () => void bannerListeners.delete(l));
export const getBanner = () => banner;
export function dismissBanner() {
  clearTimeout(bannerTimer);
  banner = null;
  bannerListeners.forEach((l) => l());
}
export function showBanner(content: BannerContent) {
  banner = { ...content, key: Date.now() };
  bannerListeners.forEach((l) => l());
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(dismissBanner, 4000);
}
const fallbackTimers = new Map<string, ReturnType<typeof setTimeout>>();
function bannerLater(key: string, ms: number, content: BannerContent) {
  clearTimeout(fallbackTimers.get(key));
  fallbackTimers.set(key, setTimeout(() => showBanner(content), Math.max(0, ms)));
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

export type PermissionStatus = 'granted' | 'denied' | 'undetermined';

export async function getPermissionStatus(): Promise<PermissionStatus> {
  try {
    const p = await Notifications.getPermissionsAsync();
    return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
  } catch (e) {
    console.log('[notif] getPermissions failed', e);
    return 'denied';
  }
}

export async function ensurePermission(): Promise<boolean> {
  try {
    const current = await Notifications.getPermissionsAsync();
    console.log('[notif] permission (current)', JSON.stringify(current));
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    const req = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowBadge: true, allowSound: true },
    });
    console.log('[notif] permission (requested)', JSON.stringify(req));
    return req.granted;
  } catch (e) {
    console.log('[notif] permission error', e);
    return false;
  }
}

/** Fires a local notification in `seconds` s. Returns the notification id (or null). */
async function fireIn(
  seconds: number,
  content: Notifications.NotificationContentInput,
  fallbackKey = 'now',
): Promise<string | null> {
  const fallback: BannerContent = {
    title: content.title ?? '',
    body: content.body ?? '',
    url: (content.data as { url?: string } | undefined)?.url,
  };
  if ((await getPermissionStatus()) !== 'granted') {
    bannerLater(fallbackKey, seconds * 1000, fallback);
    return null;
  }
  try {
    await ensureChannel();
    const id = await Notifications.scheduleNotificationAsync({
      content: { ...content, sound: true },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds,
        repeats: false,
        channelId: CHANNEL,
      },
    });
    console.log('[notif] scheduled in', seconds, 's ->', id, content.title);
    return id;
  } catch (e) {
    console.log('[notif] schedule failed', e);
    bannerLater(fallbackKey, seconds * 1000, fallback);
    return null;
  }
}

/** Demo helper: a test notification in 3 s. */
export function sendTestNotification(artistName: string): Promise<string | null> {
  return fireIn(3, { title: `${artistName} in 15 min`, body: 'Test notification · Redirect', data: { url: '/fan/lineup' } });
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
  clearTimeout(fallbackTimers.get(perfId));
  fallbackTimers.delete(perfId);
  const map = await readMap();
  const id = map[perfId];
  if (!id) return;
  delete map[perfId];
  await AsyncStorage.setItem(KEY, JSON.stringify(map)).catch(() => {});
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
}

/** 15 min before the (delay-adjusted) start; if sooner or already live, a notification in 5 s. */
export async function scheduleSetReminder(perf: Performance, artistName: string, stageName: string): Promise<void> {
  const shifted = withDelay(perf);
  const startMs = new Date(shifted.starts_at).getTime();
  const endMs = new Date(shifted.ends_at).getTime();
  const now = Date.now();
  if (endMs <= now) {
    console.log('[notif] set already over, no reminder', perf.id);
    return;
  }
  await cancelSetReminder(perf.id);
  const start = new Date(startMs);
  const hhmm = `${pad(start.getHours())}:${pad(start.getMinutes())}`;
  const data = { url: `/fan/lineup/${perf.artist_id}` };
  const triggerMs = startMs - LEAD_MS;

  let id: string | null;
  if (startMs <= now) {
    id = await fireIn(5, { title: `${artistName} is on now`, body: `${stageName} · since ${hhmm}`, data }, perf.id);
  } else if (triggerMs <= now) {
    const min = Math.max(1, Math.round((startMs - now) / 60000));
    id = await fireIn(5, { title: `${artistName} in ${min} min`, body: `${stageName} · ${hhmm}`, data }, perf.id);
  } else {
    const banner15: BannerContent = { title: `${artistName} in 15 min`, body: `${stageName} · ${hhmm}`, url: data.url };
    try {
      if ((await getPermissionStatus()) !== 'granted') throw new Error('permission not granted');
      await ensureChannel();
      id = await Notifications.scheduleNotificationAsync({
        content: { title: `${artistName} in 15 min`, body: `${stageName} · ${hhmm}`, data, sound: true },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(triggerMs), channelId: CHANNEL },
      });
      console.log('[notif] scheduled for', new Date(triggerMs).toISOString(), '->', id);
    } catch (e) {
      console.log('[notif] schedule failed', e);
      bannerLater(perf.id, triggerMs - now, banner15); // only shows if the app is open then
      id = null;
    }
  }
  if (!id) return;
  const map = await readMap();
  map[perf.id] = id;
  await AsyncStorage.setItem(KEY, JSON.stringify(map)).catch(() => {});
}

export async function notifyAlert(alert: Alert): Promise<void> {
  try {
    if (!(await ensurePermission())) throw new Error('permission not granted');
    await ensureChannel();
    const critical = alert.priority === 'critical';
    await Notifications.scheduleNotificationAsync({
      content: {
        title: alert.title,
        body: alert.body,
        data: { url: '/fan/news' },
        sound: true,
        ...(critical ? { priority: Notifications.AndroidNotificationPriority.MAX } : {}),
      },
      trigger: null,
    });
    console.log('[notif] alert shown', alert.id);
  } catch (e) {
    console.log('[notif] alert failed', e);
    showBanner({ title: alert.title, body: alert.body, url: '/fan/news', critical: alert.priority === 'critical' });
  }
}
