import { Tabs, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SetupScreen } from '../../src/features/fan/components/SetupScreen';
import { Button } from '../../src/components/Button';
import { InAppBanner } from '../../src/features/fan/components/InAppBanner';
import { FanRealtime } from '../../src/features/fan/realtime/FanRealtime';
import { ReminderToast } from '../../src/features/fan/components/ReminderToast';
import { useEventPhase } from '../../src/lib/phase';
import { colors, spacing } from '../../src/theme';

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
  const phase = useEventPhase();
  const ended = phase === 'ended';
  // 'setup' is not in EVENT_PHASES yet (Robert); compare as a string so it works once added.
  const setup = (phase as string) === 'setup';
  const [mapOpen, setMapOpen] = useState(false);
  useEffect(() => {
    if (!setup) setMapOpen(false);
  }, [setup]);

  // Jump to the phase's main tab when the organizer switches phase (and on open).
  useEffect(() => {
    if (phase === 'ended') router.navigate('/fan/recap');
  }, [phase]);

  return (
    <View style={styles.root}>
      <Tabs
        backBehavior="history"
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textDim,
          tabBarLabelStyle: { fontSize: 12, fontWeight: '700' },
          tabBarStyle: setup ? { display: 'none' } : {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            height: TAB_BAR_HEIGHT + insets.bottom,
            paddingTop: spacing.xs,
          },
          sceneStyle: { backgroundColor: colors.bg },
        }}
      >
        {/* Leaving is reached from the map and news, never a tab. */}
        <Tabs.Screen name="leaving" options={hidden} />
        <Tabs.Screen
          name="recap/index"
          options={ended ? { title: 'Last night', tabBarIcon: icon('🌙') } : { ...hidden, tabBarStyle: { display: 'none' } }}
        />
        <Tabs.Screen name="lineup/index" options={{ title: 'Lineup', tabBarIcon: icon('🎤') }} />
        <Tabs.Screen name="my-schedule" options={{ title: 'My schedule', tabBarIcon: icon('⭐') }} />
        <Tabs.Screen name="map" options={{ title: 'Map', tabBarIcon: icon('🗺️') }} />
        <Tabs.Screen name="activations/index" options={{ title: 'Activations', tabBarIcon: icon('🎁') }} />
        <Tabs.Screen name="news" options={{ title: 'News', tabBarIcon: icon('📣') }} />

        <Tabs.Screen name="lineup/[artistId]" options={hidden} />
        <Tabs.Screen name="activations/[id]" options={hidden} />
        <Tabs.Screen name="activations/coupon/[claimId]" options={{ ...hidden, tabBarStyle: { display: 'none' } }} />
        <Tabs.Screen name="recap/[day]" options={{ ...hidden, tabBarStyle: { display: 'none' } }} />
      </Tabs>

      {setup && !mapOpen ? (
        <View style={StyleSheet.absoluteFill}>
          <SetupScreen onOpenMap={() => { setMapOpen(true); router.navigate('/fan/map'); }} />
        </View>
      ) : null}
      {setup && mapOpen ? (
        <View style={[styles.back, { top: insets.top + spacing.sm }]}>
          <Button title="Back" variant="secondary" onPress={() => setMapOpen(false)} />
        </View>
      ) : null}

      <FanRealtime />
      <InAppBanner />
      <ReminderToast bottom={TAB_BAR_HEIGHT + insets.bottom + spacing.lg + 8} />

    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  back: { position: 'absolute', left: spacing.lg },
});
