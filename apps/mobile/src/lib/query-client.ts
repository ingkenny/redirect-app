import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { QueryClient } from '@tanstack/react-query';
import type { PersistQueryClientProviderProps } from '@tanstack/react-query-persist-client';

const ONE_DAY_MS = 1000 * 60 * 60 * 24;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Keep cached data long enough to be persisted and shown offline.
      gcTime: ONE_DAY_MS,
      staleTime: 1000 * 30,
      retry: 1,
      // Serve cache first; festival networks are unreliable.
      networkMode: 'offlineFirst',
    },
    mutations: {
      networkMode: 'offlineFirst',
    },
  },
});

const persister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'redirect-query-cache',
  throttleTime: 1000,
});

/** Pass to <PersistQueryClientProvider persistOptions={persistOptions}>. */
export const persistOptions: PersistQueryClientProviderProps['persistOptions'] = {
  persister,
  maxAge: ONE_DAY_MS,
  // Bump when cached data shapes change, to drop incompatible caches.
  buster: 'v1',
};
