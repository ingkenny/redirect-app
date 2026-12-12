import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SessionStatusOverlay } from '@/features/crew/components/SessionStatusOverlay';
import { tempColors } from '@/features/crew/components/tempTheme';
import { PhaseProvider } from '@/lib/phase';
import { persistOptions, queryClient } from '@/lib/query-client';
import { SessionProvider } from '@/lib/session';
import { useSessionRedirect } from '@/lib/session-redirect';

function RootNavigator() {
  useSessionRedirect();

  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: tempColors.background },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(crew)" />
        <Stack.Screen name="(fan)" />
        <Stack.Screen
          name="critical-alert"
          options={{ presentation: 'fullScreenModal', gestureEnabled: false }}
        />
      </Stack>
      <SessionStatusOverlay />
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
          <SessionProvider>
            <PhaseProvider>
              <StatusBar style="light" />
              <RootNavigator />
            </PhaseProvider>
          </SessionProvider>
        </PersistQueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: tempColors.background },
});
