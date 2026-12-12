import type { Task, TeamMemberStatus } from '@redirect/shared';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { ListItem } from '@/components/ListItem';
import { colors, radius, spacing, typography } from '@/theme';

type Props = {
  task: Task | null;
  members: TeamMemberStatus[];
  busy: boolean;
  error: string | null;
  onPick: (userId: string) => void;
  onClose: () => void;
};

/** Bottom sheet listing team members to hand a task to. */
export function AssigneePicker({ task, members, busy, error, onPick, onClose }: Props) {
  const candidates = members.filter((m) => m.profile.id !== task?.assignee_id);
  return (
    <Modal visible={task !== null} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={styles.sheet}>
        <Text style={[typography.heading, styles.title]} numberOfLines={2}>
          Give “{task?.title}” to…
        </Text>
        <ScrollView style={styles.list}>
          {candidates.map((m) => (
            <ListItem
              key={m.profile.id}
              title={m.profile.display_name ?? 'Crew member'}
              subtitle={`${m.checked_in ? 'Checked in' : 'Not checked in'} · ${m.open_tasks} open`}
              onPress={busy ? undefined : () => onPick(m.profile.id)}
            />
          ))}
        </ScrollView>
        {error ? <Text style={[typography.body, styles.error]}>{error}</Text> : null}
        <Button title={busy ? 'Reassigning…' : 'Cancel'} variant="ghost" loading={busy} onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.sm,
    maxHeight: '70%',
  },
  title: { color: colors.text },
  list: { flexGrow: 0 },
  error: { color: colors.critical },
});
