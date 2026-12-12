import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SessionStatusOverlay } from '@/features/crew/components/SessionStatusOverlay';
import { useNotificationRouting } from '@/lib/notifications';
import { PhaseProvider } from '@/lib/phase';
import { persistOptions, queryClient } from '@/lib/query-client';
import { SessionProvider } from '@/lib/session';
import { useSessionRedirect } from '@/lib/session-redirect';
import { colors, useAppFonts } from '@/theme';

// Keep the native splash up until the fonts are ready (typography reads them at render time).
SplashScreen.preventAutoHideAsync().catch(() => undefined);

function RootNavigator() {
  useSessionRedirect();
  useNotificationRouting();

  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="crew" />
        <Stack.Screen name="fan" />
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
  const [fontsReady, fontError] = useAppFonts();
  const canRender = fontsReady || fontError !== null;

  useEffect(() => {
    // On a font error typography falls back to system fonts, so the app can still start.
    if (canRender) SplashScreen.hideAsync().catch(() => undefined);
  }, [canRender]);

  if (!canRender) return null;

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
  root: { flex: 1, backgroundColor: colors.bg },
});
