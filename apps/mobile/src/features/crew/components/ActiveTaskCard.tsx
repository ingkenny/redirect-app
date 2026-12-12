import type { Task } from '@redirect/shared';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { Overline } from '@/components/Overline';
import { colors, spacing, typography } from '@/theme';
import { taskStatusLabel, taskStatusTone } from '../utils/format';

type Props = { task: Task | null; openCount: number };

export function ActiveTaskCard({ task, openCount }: Props) {
  if (!task) {
    return (
      <Card>
        <Overline>Active task</Overline>
        <Text style={[typography.body, styles.muted]}>No open tasks. Check in with your lead.</Text>
      </Card>
    );
  }

  const more = openCount - 1;
  return (
    <Card
      onPress={() => router.push({ pathname: '/crew/tasks/[id]', params: { id: task.id } }, { withAnchor: true })}
      accessibilityLabel={`Active task: ${task.title}`}
    >
      <View style={styles.content}>
        <View style={styles.row}>
          <Overline>Active task</Overline>
          <Badge label={taskStatusLabel[task.status]} tone={taskStatusTone[task.status]} />
        </View>
        <Text style={[typography.bodyStrong, styles.title]}>{task.title}</Text>
        {more > 0 ? (
          <Text style={[typography.caption, styles.muted]}>+{more} more open · tap for details</Text>
        ) : (
          <Text style={[typography.caption, styles.muted]}>Tap for details</Text>
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { color: colors.text },
  muted: { color: colors.textMuted },
});
