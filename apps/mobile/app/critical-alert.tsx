import { useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { findCachedAlert, formatAlertTime } from '@/features/crew/utils/alerts';
import { setCriticalAlertOpen } from '@/features/crew/utils/criticalAlertState';
import { routes } from '@/lib/routes';
import { useSession } from '@/lib/session';
import { colors, spacing, typography } from '@/theme';

const BUZZ_TIMES = 3;
const BUZZ_GAP_MS = 700;

/** Full-screen critical alert, opened by useCrewAlerts from any crew screen. */
export default function CriticalAlertScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { eventId } = useSession();
  const queryClient = useQueryClient();
  const alert = eventId && id ? findCachedAlert(queryClient, eventId, id) : null;

  useEffect(() => {
    setCriticalAlertOpen(true);
    let count = 0;
    const buzz = () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
    buzz();
    const timer = setInterval(() => {
      count += 1;
      buzz();
      if (count >= BUZZ_TIMES - 1) clearInterval(timer);
    }, BUZZ_GAP_MS);
    return () => {
      clearInterval(timer);
      setCriticalAlertOpen(false);
    };
  }, []);

  const dismiss = () => (router.canGoBack() ? router.back() : router.replace(routes.crewHome));

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.body}>
        <Text style={styles.icon} accessibilityElementsHidden>
          🚨
        </Text>
        <Text style={[typography.overline, styles.overline]}>Critical alert</Text>
        <Text style={[typography.display, styles.title]} accessibilityRole="header">
          {alert?.title ?? 'Critical alert'}
        </Text>
        <Text style={[typography.body, styles.text]}>
          {alert?.body ?? 'Check the Alerts tab for details and follow your team lead.'}
        </Text>
        {alert ? <Text style={[typography.caption, styles.time]}>{formatAlertTime(alert.created_at)}</Text> : null}
      </View>
      <Button title="Got it" size="lg" fullWidth onPress={dismiss} accessibilityLabel="Acknowledge the alert" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.critical, padding: spacing.xl, justifyContent: 'space-between' },
  body: { flex: 1, justifyContent: 'center', gap: spacing.md },
  icon: { fontSize: 72 },
  overline: { color: colors.bg },
  title: { color: colors.bg },
  text: { color: colors.bg, fontSize: 20, lineHeight: 28 },
  time: { color: colors.bg, opacity: 0.8 },
});
