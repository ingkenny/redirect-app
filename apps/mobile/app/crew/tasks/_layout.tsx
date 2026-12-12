import { Stack } from 'expo-router';

import { CrewAccountButton } from '@/features/crew/components/CrewAccountButton';
import { colors, typography } from '@/theme';

// Opening a task from Now still puts the list underneath, so Back works.
export const unstable_settings = { initialRouteName: 'index' };

export default function TasksLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        headerTitleStyle: typography.heading,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.bg },
        headerRight: () => <CrewAccountButton />,
      }}
    >
      <Stack.Screen name="index" options={{ title: 'My tasks' }} />
      <Stack.Screen name="[id]" options={{ title: 'Task' }} />
    </Stack>
  );
}
