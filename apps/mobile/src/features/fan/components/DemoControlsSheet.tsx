import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { EVENT_PHASES, withDelay, type EventPhase, type Performance } from '@redirect/shared';
import { Button } from '../../../components/Button';
import { colors, radius, spacing, typography } from '../../../theme';
import { useDemoSetPhase } from '../hooks/useDemoPhaseCycle';
import { useFanEventId } from '../hooks/useFanEventId';
import { setState } from '../hooks/useLineup';
import { emitDemoAlert } from '../mocks/alerts';
import { sendTestNotification } from '../notifications';

/** Hidden demo panel (mock mode only; the caller must not render it otherwise). */
export function DemoControlsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const eventId = useFanEventId();
  const queryClient = useQueryClient();
  const setPhase = useDemoSetPhase();
  const [msg, setMsg] = useState<string | null>(null);

  const delaySet = () => {
    const now = Date.now();
    const key = ['fan', 'lineup', eventId];
    const list = queryClient.getQueryData<Performance[]>(key);
    const target =
      list?.find((p) => setState(p, now) === 'live') ??
      [...(list ?? [])].filter((p) => setState(p, now) === 'upcoming').sort((a, b) => a.starts_at.localeCompare(b.starts_at))[0];
    if (!list || !target) return setMsg('No live or upcoming set to delay');
    queryClient.setQueryData<Performance[]>(key, list.map((p) => (p.id === target.id ? { ...p, delay_min: p.delay_min + 15 } : p)));
    setMsg(`Delayed +15 min (now ${withDelay({ ...target, delay_min: target.delay_min + 15 }).starts_at.slice(11, 16)} UTC)`);
  };

  const sendAlert = () => {
    const now = Date.now();
    emitDemoAlert({
      id: `demo-alert-${now}`,
      event_id: eventId,
      author_id: null,
      title: 'Storm warning: seek shelter',
      body: 'Lightning detected nearby. Move away from the beach and stages.',
      priority: 'critical',
      audience: { is_public: true },
      created_at: new Date(now).toISOString(),
    });
    setMsg('Critical alert sent');
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close demo controls" />
      <View style={styles.sheet}>
        <Text style={[typography.title, { color: colors.text }]}>Demo controls</Text>
        <Text style={[typography.label, { color: colors.textMuted }]}>Phase</Text>
        <View style={styles.row}>
          {EVENT_PHASES.filter((p) => p !== 'exit').map((ph) => (
            <Button key={ph} title={ph} variant="secondary" onPress={() => { setPhase(ph); setMsg(`Phase: ${ph}`); }} style={styles.flex} />
          ))}
          {/* 'setup' is not in EVENT_PHASES yet: set as a string. */}
          <Button title="setup" variant="secondary" onPress={() => { setPhase('setup' as EventPhase); setMsg('Phase: setup'); }} style={styles.flex} />
        </View>
        <Button title="Send public alert" variant="danger" onPress={sendAlert} />
        <Button title="Delay a set +15 min" variant="secondary" onPress={delaySet} />
        <Button title="Send test notification" variant="secondary" onPress={() => { void sendTestNotification('Test artist'); setMsg('Notification in 3 s'); }} />
        {msg ? <Text style={[typography.body, { color: colors.primary }]}>{msg}</Text> : null}
        <Button title="Close" variant="ghost" onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.sm,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  flex: { flexGrow: 1 },
});
