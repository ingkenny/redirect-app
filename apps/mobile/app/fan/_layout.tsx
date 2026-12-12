import { Tabs, router, usePathname } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { InAppBanner } from '../../src/features/fan/components/InAppBanner';
import { ReminderToast } from '../../src/features/fan/components/ReminderToast';
import { useEventPhase } from '../../src/lib/phase';
import { colors, minTouch, radius, spacing, typography, withAlpha } from '../../src/theme';

const TAB_BAR_HEIGHT = 64;

function icon(glyph: string) {
  return ({ focused }: { focused: boolean }) => (
    <Text style={{ fontSize: 22, opacity: focused ? 1 : 0.55 }}>{glyph}</Text>
  );
}

export const unstable_settings = { initialRouteName: 'lineup/index' };

const hidden = { href: null } as const;

export default function FanLayout() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const phase = useEventPhase();
  const leaving = phase === 'exit';
  const ended = phase === 'ended';
  const showAsk = !pathname.includes('assistant') && !pathname.includes('recap');

  // Jump to the phase's main tab when the organizer switches phase (and on open).
  useEffect(() => {
    if (phase === 'exit') router.navigate('/fan/leaving');
    else if (phase === 'ended') router.navigate('/fan/recap');
  }, [phase]);

  return (
    <View style={styles.root}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textDim,
          tabBarLabelStyle: { fontSize: 12, fontWeight: '700' },
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            height: TAB_BAR_HEIGHT + insets.bottom,
            paddingTop: spacing.xs,
          },
          sceneStyle: { backgroundColor: colors.bg },
        }}
      >
        {/* Declared first so they become the first tab when their phase is on. */}
        <Tabs.Screen
          name="leaving"
          options={leaving ? { title: 'Leaving', tabBarIcon: icon('🚪'), tabBarBadge: '!', tabBarBadgeStyle: { backgroundColor: colors.accent } } : hidden}
        />
        <Tabs.Screen
          name="recap/index"
          options={ended ? { title: 'Last night', tabBarIcon: icon('🌙') } : { ...hidden, tabBarStyle: { display: 'none' } }}
        />
        <Tabs.Screen name="lineup/index" options={{ title: 'Lineup', tabBarIcon: icon('🎤') }} />
        <Tabs.Screen name="my-schedule" options={{ title: 'My schedule', tabBarIcon: icon('⭐') }} />
        <Tabs.Screen name="map" options={{ title: 'Map', tabBarIcon: icon('🗺️') }} />
        <Tabs.Screen name="activations/index" options={{ title: 'Activations', tabBarIcon: icon('🎁') }} />
        <Tabs.Screen name="news" options={{ title: 'News', tabBarIcon: icon('📣') }} />

        <Tabs.Screen name="assistant" options={{ ...hidden, tabBarStyle: { display: 'none' } }} />
        <Tabs.Screen name="lineup/[artistId]" options={hidden} />
        <Tabs.Screen name="activations/[id]" options={hidden} />
        <Tabs.Screen name="recap/[day]" options={{ ...hidden, tabBarStyle: { display: 'none' } }} />
      </Tabs>

      <InAppBanner />
      <ReminderToast bottom={TAB_BAR_HEIGHT + insets.bottom + spacing.lg + 8} />

      {showAsk ? (
        <Pressable
          onPress={() => router.push('/fan/assistant')}
          accessibilityRole="button"
          accessibilityLabel="Ask the festival assistant"
          style={({ pressed }) => [
            styles.ask,
            { bottom: TAB_BAR_HEIGHT + insets.bottom + spacing.lg },
            pressed && styles.askPressed,
          ]}
        >
          <Text style={styles.askIcon}>✨</Text>
          <Text style={[typography.buttonLabel, { color: colors.onAccent }]}>Ask</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  ask: {
    position: 'absolute',
    right: spacing.lg,
    minHeight: minTouch + 8,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: withAlpha(colors.text, 0.25),
    shadowColor: colors.accent,
    shadowOpacity: 0.6,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  askPressed: { backgroundColor: colors.accentPressed },
  askIcon: { fontSize: 20 },
});
