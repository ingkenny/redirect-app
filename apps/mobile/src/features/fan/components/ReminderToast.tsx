import { useSyncExternalStore } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography, withAlpha } from '../../../theme';
import { getReminderHint, subscribeReminderHint } from '../notifications';

/** Short confirmation shown for 3 s after a set is starred. */
export function ReminderToast({ bottom }: { bottom: number }) {
  const visible = useSyncExternalStore(subscribeReminderHint, getReminderHint);
  if (!visible) return null;
  return (
    <View pointerEvents="none" style={[styles.wrap, { bottom }]} accessibilityLiveRegion="polite">
      <Text style={[typography.body, styles.text]}>🔔 We'll remind you 15 min before</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: spacing.lg,
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: withAlpha(colors.text, 0.25),
  },
  text: { color: colors.text, fontWeight: '700' },
});
