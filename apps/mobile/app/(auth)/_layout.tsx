import { Stack } from 'expo-router';

import { colors } from '@/theme';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="login" options={{ title: 'Crew sign in' }} />
      <Stack.Screen name="join" options={{ title: 'Join with a code' }} />
      <Stack.Screen name="seller" options={{ headerShown: false, gestureEnabled: false }} />
    </Stack>
  );
}
