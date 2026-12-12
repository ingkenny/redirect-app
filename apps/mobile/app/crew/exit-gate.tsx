import * as Haptics from 'expo-haptics';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { QueueMeter } from '@/components/QueueMeter';
import { ErrorView } from '@/features/crew/components/ErrorView';
import { GateStatusPicker } from '@/features/crew/components/GateStatusPicker';
import { LoadingView } from '@/features/crew/components/LoadingView';
import { WaitStepper } from '@/features/crew/components/WaitStepper';
import { useCurrentShift } from '@/features/crew/hooks/useCurrentShift';
import { useGateStatus } from '@/features/crew/hooks/useGateStatus';
import { getErrorMessage } from '@/lib/errors';
import { colors, spacing, typography } from '@/theme';

/** Exit staff: report how busy the gate is. Big targets, high contrast, one hand. */
export default function ExitGateScreen() {
  const shift = useCurrentShift();
  const post = shift.data?.post ?? null;
  const poiId = post?.kind === 'exit' ? post.id : null;
  const { query, exit, update } = useGateStatus(poiId);

  if (shift.isPending || (poiId && query.isPending)) return <LoadingView label="Loading your gate…" />;
  if (!poiId) {
    return <EmptyState emoji="🚪" title="Not at an exit" message="Your current post is not an exit gate." />;
  }
  if (query.isError) return <ErrorView error={query.error} onRetry={() => void query.refetch()} title="Could not load the gate" />;
  if (!exit) return <EmptyState emoji="🚪" title="Gate not found" message="Ask an organizer to set up this exit." />;

  const { gate } = exit;
  const toggleOpen = () => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
    update.mutate({ is_open: !gate.is_open });
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={[typography.title, styles.text]} numberOfLines={1}>
          {exit.poi.name}
        </Text>
        {gate.is_open ? <QueueMeter level={gate.queue_level} waitMin={gate.wait_min} size="lg" /> : null}
      </View>

      <Button
        title={gate.is_open ? '🟢 OPEN · tap to close' : '⛔ CLOSED · tap to open'}
        variant={gate.is_open ? 'secondary' : 'danger'}
        size="lg"
        fullWidth
        onPress={toggleOpen}
      />

      <GateStatusPicker value={gate.queue_level} onChange={(queue_level) => update.mutate({ queue_level })} disabled={!gate.is_open} />
      <WaitStepper value={gate.wait_min} onChange={(wait_min) => update.mutate({ wait_min })} disabled={!gate.is_open} />

      {update.isError ? <Text style={[typography.bodyStrong, styles.error]}>{getErrorMessage(update.error)}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
  header: { gap: spacing.sm },
  text: { color: colors.text },
  error: { color: colors.critical, textAlign: 'center' },
});
