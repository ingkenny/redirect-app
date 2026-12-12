import { router, usePathname } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useEffect, useRef } from 'react';

import { CrewAccountButton } from '@/features/crew/components/CrewAccountButton';
import { CrewAlertsProvider } from '@/features/crew/hooks/CrewAlertsContext';
import { HeaderBackButton } from '@/features/crew/components/HeaderBackButton';
import { TabIcon } from '@/features/crew/components/TabIcon';
import { useCurrentShift } from '@/features/crew/hooks/useCurrentShift';
import { CREW_SCREENS, crewTabsFor, type CrewScreen } from '@/features/crew/utils/crewTabs';
import { openedFromNotification, registerPushToken } from '@/lib/notifications';
import { useEventPhase } from '@/lib/phase';
import { routes } from '@/lib/routes';
import { useSession } from '@/lib/session';
import { colors, typography } from '@/theme';

const ALL_SCREENS = Object.keys(CREW_SCREENS) as CrewScreen[];

export default function CrewLayout() {
  const { membership } = useSession();
  const phase = useEventPhase();
  const shift = useCurrentShift();
  const atExitPost = shift.data?.post?.kind === 'exit';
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

  // Land on the phase's first tab: once at launch (unless a notification url or a deep link decides),
  // then on every phase change while the app is open. Waits for the shift (exit posts) to be known.
  const pathname = usePathname();
  const ready = phase !== 'exit' || !shift.isPending;
  const lastFirstTab = useRef<CrewScreen | null>(null);
  useEffect(() => {
    if (!ready) return;
    const previous = lastFirstTab.current;
    lastFirstTab.current = firstTab;
    if (previous === firstTab) return;
    if (previous === null && (firstTab === 'now' || pathname !== routes.crewHome || openedFromNotification())) return;
    router.navigate(`/crew/${firstTab}`);
    // pathname is read only for the launch decision.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, firstTab]);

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
          headerRight: () => <CrewAccountButton />,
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
