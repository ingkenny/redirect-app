import { Stack } from 'expo-router';

import { tempColors } from '@/features/crew/components/tempTheme';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: tempColors.background },
        headerTintColor: tempColors.text,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: tempColors.background },
      }}
    >
      <Stack.Screen name="login" options={{ title: 'Crew sign in' }} />
      <Stack.Screen name="join" options={{ title: 'Join with a code' }} />
    </Stack>
  );
}
