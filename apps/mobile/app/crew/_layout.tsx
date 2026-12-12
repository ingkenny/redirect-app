import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useEffect, useRef } from 'react';

import { CrewAlertsProvider } from '@/features/crew/hooks/CrewAlertsContext';
import { HeaderBackButton } from '@/features/crew/components/HeaderBackButton';
import { TabIcon } from '@/features/crew/components/TabIcon';
import { useCurrentShift } from '@/features/crew/hooks/useCurrentShift';
import { CREW_SCREENS, crewTabsFor, type CrewScreen } from '@/features/crew/utils/crewTabs';
import { registerPushToken } from '@/lib/notifications';
import { useEventPhase } from '@/lib/phase';
import { useSession } from '@/lib/session';
import { colors, typography } from '@/theme';

const ALL_SCREENS = Object.keys(CREW_SCREENS) as CrewScreen[];

export default function CrewLayout() {
  const { membership } = useSession();
  const phase = useEventPhase();
  const atExitPost = useCurrentShift().data?.post?.kind === 'exit';
  const isLead = membership?.role === 'lead';
  const userId = membership?.user_id;

  // Phase-aware tab bar: visible tabs first (in order), the rest hidden but still routable.
  const tabs = crewTabsFor({ phase, isLead, atExitPost });
  const screens = [...tabs, ...ALL_SCREENS.filter((s) => !tabs.includes(s))];
  const firstTab = tabs[0]!;

  // Crew get alert pushes: save this device's push token once per signed-in crew member.
  useEffect(() => {
    if (userId) void registerPushToken();
  }, [userId]);

  // When the phase (or the first tab) changes while the app is open, jump to the new first tab.
  const lastFirstTab = useRef(firstTab);
  useEffect(() => {
    if (lastFirstTab.current === firstTab) return;
    lastFirstTab.current = firstTab;
    router.navigate(`/crew/${firstTab}`);
  }, [firstTab]);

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
        {screens.map((name) => {
          const { title, emoji, ownHeader } = CREW_SCREENS[name];
          const visible = tabs.includes(name);
          return (
            <Tabs.Screen
              key={name}
              name={name}
              options={{
                title,
                headerShown: !ownHeader,
                // `href: null` removes the tab without removing the route.
                href: visible ? undefined : null,
                headerLeft: visible ? undefined : () => <HeaderBackButton />,
                tabBarIcon: ({ focused }) => <TabIcon emoji={emoji} focused={focused} />,
              }}
            />
          );
        })}
      </Tabs>
    </CrewAlertsProvider>
  );
}
