import { Tabs } from 'expo-router/js-tabs';
import { useEffect } from 'react';

import { CrewAlertsProvider } from '@/features/crew/hooks/CrewAlertsContext';
import { HeaderBackButton } from '@/features/crew/components/HeaderBackButton';
import { TabIcon } from '@/features/crew/components/TabIcon';
import { registerPushToken } from '@/lib/notifications';
import { useSession } from '@/lib/session';
import { colors, typography } from '@/theme';

/** Screens reachable by navigation only, never shown in the tab bar. */
const HIDDEN_SCREENS: { name: string; title: string }[] = [
  { name: 'report', title: 'Report incident' },
  { name: 'assistant', title: 'Assistant' },
  { name: 'exit-gate', title: 'Exit gate' },
  { name: 'cleanup', title: 'Cleanup' },
  { name: 'cleanup-team', title: 'Cleanup team' },
  { name: 'recap', title: 'Shift recap' },
];

export default function CrewLayout() {
  const { membership } = useSession();
  const isLead = membership?.role === 'lead';
  const userId = membership?.user_id;

  // Crew get alert pushes: save this device's push token once per signed-in crew member.
  useEffect(() => {
    if (userId) void registerPushToken();
  }, [userId]);

  return (
    <CrewAlertsProvider>
      <Tabs
        backBehavior="history"
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerTitleStyle: typography.heading,
          headerShadowVisible: false,
          sceneStyle: { backgroundColor: colors.bg },
          tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textDim,
          tabBarLabelStyle: typography.caption,
        }}
      >
        <Tabs.Screen
          name="now"
          options={{
            title: 'Now',
            headerShown: false,
            tabBarIcon: ({ focused }) => <TabIcon emoji="⚡" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="tasks"
          options={{
            title: 'Tasks',
            headerShown: false,
            tabBarIcon: ({ focused }) => <TabIcon emoji="✅" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="map"
          options={{
            title: 'Map',
            tabBarIcon: ({ focused }) => <TabIcon emoji="🗺️" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="alerts"
          options={{
            title: 'Alerts',
            tabBarIcon: ({ focused }) => <TabIcon emoji="📣" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="info"
          options={{
            title: 'Info',
            tabBarIcon: ({ focused }) => <TabIcon emoji="ℹ️" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="team"
          options={{
            title: 'Team',
            // Leads only; `href: null` removes the tab without removing the route.
            href: isLead ? undefined : null,
            tabBarIcon: ({ focused }) => <TabIcon emoji="👥" focused={focused} />,
          }}
        />
        {HIDDEN_SCREENS.map(({ name, title }) => (
          <Tabs.Screen
            key={name}
            name={name}
            options={{ title, href: null, headerLeft: () => <HeaderBackButton /> }}
          />
        ))}
      </Tabs>
    </CrewAlertsProvider>
  );
}
