import { router, usePathname } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useEffect, useRef } from 'react';

import { CrewAccountButton } from '@/features/crew/components/CrewAccountButton';
import { CrewAlertsProvider } from '@/features/crew/hooks/CrewAlertsContext';
import { HeaderBackButton } from '@/features/crew/components/HeaderBackButton';
import { TabIcon } from '@/features/crew/components/TabIcon';
import { useCurrentShift } from '@/features/crew/hooks/useCurrentShift';
import { CREW_SCREENS, crewPhase, crewScreenEmoji, crewScreenTitle, crewTabsFor, type CrewScreen } from '@/features/crew/utils/crewTabs';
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

  // Land on the phase's first tab: at launch for setup/cleanup/ended (unless a notification url or a deep link
  // decides), and on every phase change while the app is open. In live everyone lands on Now: for exit
  // staff the gate is only the first tab, never an automatic jump.
  const pathname = usePathname();
  const normalizedPhase = crewPhase(phase);
  const target: CrewScreen = normalizedPhase === 'live' ? 'now' : firstTab;
  const lastPhase = useRef<typeof normalizedPhase | null>(null);
  useEffect(() => {
    const previous = lastPhase.current;
    lastPhase.current = normalizedPhase;
    if (previous === normalizedPhase) return;
    if (previous === null && (target === 'now' || pathname !== routes.crewHome || openedFromNotification())) return;
    router.navigate(`/crew/${target}`);
    // Only phase changes trigger a jump; pathname and target are read at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [normalizedPhase]);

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
          const { ownHeader } = CREW_SCREENS[name];
          const title = crewScreenTitle(name, phase);
          const emoji = crewScreenEmoji(name, phase);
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
