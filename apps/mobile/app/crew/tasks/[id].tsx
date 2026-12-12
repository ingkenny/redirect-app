import { formatTime } from '@redirect/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Badge } from '@/components/Badge';
import { EmptyState } from '@/components/EmptyState';
import { Overline } from '@/components/Overline';
import { ErrorView } from '@/features/crew/components/ErrorView';
import { LoadingView } from '@/features/crew/components/LoadingView';
import { PostMap } from '@/features/crew/components/PostMap';
import { TaskStatusActions } from '@/features/crew/components/TaskStatusActions';
import { useMyTasks } from '@/features/crew/hooks/useMyTasks';
import { usePoiNames } from '@/features/crew/hooks/usePoiNames';
import { taskPriorityTone, taskStatusLabel, taskStatusTone } from '@/features/crew/utils/format';
import { colors, spacing, typography } from '@/theme';

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const tasksQuery = useMyTasks();
  const poiNames = usePoiNames();

  if (tasksQuery.isPending) return <LoadingView label="Loading task…" />;
  if (tasksQuery.isError) {
    return <ErrorView error={tasksQuery.error} onRetry={() => void tasksQuery.refetch()} title="Could not load the task" />;
  }

  const task = tasksQuery.data.find((t) => t.id === id);
  if (!task) {
    return (
      <EmptyState
        emoji="🔍"
        title="Task not found"
        message="It may have been reassigned to someone else."
        actionLabel="Back to tasks"
        onAction={() => router.back()}
      />
    );
  }

  const locationName = task.poi_id ? poiNames[task.poi_id] ?? 'Location on map' : null;

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <View style={styles.badges}>
        <Badge label={taskStatusLabel[task.status]} tone={taskStatusTone[task.status]} dot />
        <Badge label={`${task.priority} priority`} tone={taskPriorityTone[task.priority]} />
        {task.due_at ? <Badge label={`Due ${formatTime(task.due_at)}`} tone="neutral" /> : null}
      </View>

      <Text style={[typography.title, styles.title]}>{task.title}</Text>
      {task.description ? <Text style={[typography.body, styles.body]}>{task.description}</Text> : null}

      <TaskStatusActions task={task} />

      <View style={styles.section}>
        <Overline>Location</Overline>
        {task.poi_id ? (
          <>
            <Text style={[typography.bodyStrong, styles.body]}>📍 {locationName}</Text>
            <PostMap highlightPoiId={task.poi_id} height={260} />
          </>
        ) : (
          <Text style={[typography.body, styles.muted]}>This task has no location.</Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  title: { color: colors.text },
  body: { color: colors.textMuted },
  muted: { color: colors.textDim },
  section: { gap: spacing.sm },
});
