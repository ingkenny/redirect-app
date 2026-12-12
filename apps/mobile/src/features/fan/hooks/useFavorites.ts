import { useCallback, useEffect, useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Favorite performance ids, saved on the device (AsyncStorage) and shared by every screen.
// TEMP: once api + session exist, also sync: api.lineup.listFavorites(eventId) on load and
// api.lineup.toggleFavorite(performanceId) after each local toggle (fire-and-forget, local stays the source for the UI).

const KEY = 'fan:favorites';
let ids: ReadonlySet<string> = new Set();
let loaded = false;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

const notify = () => listeners.forEach((l) => l());

function load(): Promise<void> {
  loading ??= AsyncStorage.getItem(KEY)
    .then((raw) => {
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) ids = new Set(parsed.filter((v): v is string => typeof v === 'string'));
    })
    .catch(() => {})
    .finally(() => {
      loaded = true;
      notify();
    });
  return loading;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export type UseFavoritesResult = {
  ids: ReadonlySet<string>;
  isLoaded: boolean;
  isFavorite: (performanceId: string) => boolean;
  toggle: (performanceId: string) => void;
};

export function useFavorites(): UseFavoritesResult {
  const current = useSyncExternalStore(subscribe, () => ids);
  const isLoaded = useSyncExternalStore(subscribe, () => loaded);

  useEffect(() => {
    void load();
  }, []);

  const isFavorite = useCallback((id: string) => current.has(id), [current]);

  const toggle = useCallback((id: string) => {
    const next = new Set(ids);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    ids = next;
    notify();
    AsyncStorage.setItem(KEY, JSON.stringify([...next])).catch(() => {});
  }, []);

  return { ids: current, isLoaded, isFavorite, toggle };
}
