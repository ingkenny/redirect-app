import { TASK_STATUSES, type Task, type TaskStatus } from '@redirect/shared';
import { useMemo } from 'react';
import { RefreshControl, SectionList, StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/EmptyState';
import { Overline } from '@/components/Overline';
import { ErrorView } from '@/features/crew/components/ErrorView';
import { LoadingView } from '@/features/crew/components/LoadingView';
import { TaskItem } from '@/features/crew/components/TaskItem';
import { useMyTasks } from '@/features/crew/hooks/useMyTasks';
import { usePoiNames } from '@/features/crew/hooks/usePoiNames';
import { compareTasks, taskStatusLabel } from '@/features/crew/utils/format';
import { colors, spacing } from '@/theme';

type Section = { status: TaskStatus; title: string; data: Task[] };

function groupByStatus(tasks: Task[]): Section[] {
  return TASK_STATUSES.map((status) => ({
    status,
    title: `${taskStatusLabel[status]} (${tasks.filter((t) => t.status === status).length})`,
    data: tasks.filter((t) => t.status === status).sort(compareTasks),
  })).filter((section) => section.data.length > 0);
}

export default function TasksScreen() {
  const tasksQuery = useMyTasks();
  const poiNames = usePoiNames();
  const sections = useMemo(() => groupByStatus(tasksQuery.data ?? []), [tasksQuery.data]);

  if (tasksQuery.isPending) return <LoadingView label="Loading your tasks…" />;
  if (tasksQuery.isError) {
    return <ErrorView error={tasksQuery.error} onRetry={() => void tasksQuery.refetch()} title="Could not load tasks" />;
  }

  return (
    <SectionList
      style={styles.list}
      contentContainerStyle={sections.length === 0 ? styles.emptyContent : styles.content}
      sections={sections}
      keyExtractor={(task) => task.id}
      renderSectionHeader={({ section }) => (
        <View style={styles.header}>
          <Overline color={section.status === 'done' ? colors.textDim : colors.primary}>{section.title}</Overline>
        </View>
      )}
      renderItem={({ item }) => <TaskItem task={item} locationName={item.poi_id ? poiNames[item.poi_id] ?? null : null} />}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      stickySectionHeadersEnabled={false}
      refreshControl={
        <RefreshControl
          refreshing={tasksQuery.isRefetching}
          onRefresh={() => void tasksQuery.refetch()}
          tintColor={colors.primary}
        />
      }
      ListEmptyComponent={
        <EmptyState emoji="🎉" title="No tasks" message="Nothing assigned to you yet. Pull down to refresh." />
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxxl },
  emptyContent: { flexGrow: 1 },
  header: { paddingTop: spacing.xl, paddingBottom: spacing.sm, backgroundColor: colors.bg },
  separator: { height: 1, backgroundColor: colors.border },
});
