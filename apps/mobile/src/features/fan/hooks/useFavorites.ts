import { useCallback, useEffect, useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../../../lib/api';
import { useFanEventId } from './useFanEventId';

// Favorite performance ids, saved on the device (AsyncStorage) and shared by every screen.
// Synced with the backend: server favorites are merged in on load, each toggle is sent fire-and-forget
// (local stays the source for the UI, so it works offline).

const KEY = 'fan:favorites';
let ids: ReadonlySet<string> = new Set();
let loaded = false;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

const notify = () => listeners.forEach((l) => l());
const save = () => AsyncStorage.setItem(KEY, JSON.stringify([...ids])).catch(() => {});
let syncedEventId: string | null = null;

/** Merges the server favorites into the local set once per event. */
function sync(eventId: string) {
  if (!eventId || syncedEventId === eventId) return;
  syncedEventId = eventId;
  void Promise.all([load(), api.lineup.listFavorites(eventId)])
    .then(([, server]) => {
      const missing = server.filter((f) => !ids.has(f.performance_id));
      if (missing.length === 0) return;
      ids = new Set([...ids, ...missing.map((f) => f.performance_id)]);
      notify();
      void save();
    })
    .catch(() => {
      syncedEventId = null;
    });
}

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

  const eventId = useFanEventId();

  useEffect(() => {
    void load();
    sync(eventId);
  }, [eventId]);

  const isFavorite = useCallback((id: string) => current.has(id), [current]);

  const toggle = useCallback((id: string) => {
    const next = new Set(ids);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    ids = next;
    notify();
    void save();
    api.lineup.toggleFavorite(id).catch(() => {});
  }, []);

  return { ids: current, isLoaded, isFavorite, toggle };
}
