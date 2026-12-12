// Push notifications: tap routing, permission and Expo push token.
// setNotificationHandler (foreground display) is set by the fan side in src/features/fan/notifications.ts.
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { router, useSegments, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { api } from './api';
import { resolveRedirect } from './session-redirect';
import { useSession } from './session';

type PendingTap = { id: string; url: string };

/** Notification ids already routed, so the cold-start response and the listener never both navigate. */
const handled = new Set<string>();

function toPendingTap(response: Notifications.NotificationResponse | null): PendingTap | null {
  const url = response?.notification.request.content.data?.url;
  if (typeof url !== 'string' || !url.startsWith('/')) return null;
  return { id: response!.notification.request.identifier, url };
}

/**
 * True when the app was opened from a notification that carries a url (pending or already routed).
 * Screens that redirect on launch must let that url win.
 */
export function openedFromNotification(): boolean {
  return handled.size > 0 || toPendingTap(Notifications.getLastNotificationResponse()) !== null;
}

/**
 * Opens `data.url` (e.g. /crew/alerts, /fan/news) when a notification is tapped.
 * Also handles the tap that cold-started the app, once, after the session has loaded
 * and the role redirect has settled. Call once in the root layout.
 */
export function useNotificationRouting(): void {
  const { status, user, membership } = useSession();
  const segments = useSegments();
  // Cold start: the response that launched the app (read synchronously, once).
  const [pending, setPending] = useState<PendingTap | null>(() => toPendingTap(Notifications.getLastNotificationResponse()));

  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const tap = toPendingTap(response);
      if (tap && !handled.has(tap.id)) setPending(tap);
    });
    return () => sub.remove();
  }, []);

  const settled = status === 'ready' && resolveRedirect(user, membership, segments) === null;

  useEffect(() => {
    if (!pending || !settled) return;
    setPending(null);
    if (handled.has(pending.id)) return;
    handled.add(pending.id);
    Notifications.clearLastNotificationResponse();
    router.push(pending.url as Href);
  }, [pending, settled]);
}

/** Asks for notification permission only if not granted yet. Returns whether notifications are allowed. */
export async function ensureNotificationPermission(): Promise<boolean> {
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted;
  } catch {
    return false;
  }
}

/**
 * Gets the Expo push token and saves it in the signed-in person's profile.
 * Returns the token, or null when not possible (simulator, no permission, Expo Go on Android, offline...).
 */
export async function registerPushToken(): Promise<string | null> {
  if (!Device.isDevice) return null;
  if (!(await ensureNotificationPermission())) return null;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Default',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    const { data: token } = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
    await api.auth.savePushToken(token);
    return token;
  } catch (error) {
    console.warn('[notifications] push token not registered:', error);
    return null;
  }
}
