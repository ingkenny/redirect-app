import type { Task } from '@redirect/shared';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Overline } from '@/components/Overline';
import { ActiveTaskCard } from '@/features/crew/components/ActiveTaskCard';
import { BriefingCard } from '@/features/crew/components/BriefingCard';
import { ErrorView } from '@/features/crew/components/ErrorView';
import { LeadContactCard } from '@/features/crew/components/LeadContactCard';
import { LoadingView } from '@/features/crew/components/LoadingView';
import { MockPhaseSwitcher } from '@/features/crew/components/MockPhaseSwitcher';
import { PostMap } from '@/features/crew/components/PostMap';
import { ShiftCard } from '@/features/crew/components/ShiftCard';
import { useCurrentShift } from '@/features/crew/hooks/useCurrentShift';
import { useMyTasks } from '@/features/crew/hooks/useMyTasks';
import { useNow } from '@/features/crew/hooks/useNow';
import { compareTasks } from '@/features/crew/utils/format';
import { isMockMode } from '@/lib/api';
import { useSession } from '@/lib/session';
import { colors, spacing, typography } from '@/theme';

/** In-progress first, then the most urgent to-do. */
function pickActiveTask(tasks: Task[]): { task: Task | null; openCount: number } {
  const open = tasks.filter((t) => t.status !== 'done');
  const inProgress = open.filter((t) => t.status === 'in_progress').sort(compareTasks);
  const todo = open.filter((t) => t.status === 'todo').sort(compareTasks);
  return { task: inProgress[0] ?? todo[0] ?? null, openCount: open.length };
}

export default function NowScreen() {
  const { user, event, signOut } = useSession();
  const now = useNow();
  const shiftQuery = useCurrentShift();
  const tasksQuery = useMyTasks();

  const active = useMemo(() => pickActiveTask(tasksQuery.data ?? []), [tasksQuery.data]);
  const current = shiftQuery.data;

  const refresh = () => {
    void shiftQuery.refetch();
    void tasksQuery.refetch();
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={shiftQuery.isRefetching} onRefresh={refresh} tintColor={colors.primary} />
        }
      >
        <View style={styles.header}>
          <Overline color={colors.textMuted}>{event?.name ?? 'Festival'}</Overline>
          <Text style={[typography.display, styles.title]}>Now</Text>
        </View>

        <Button
          title="🚨 Report incident"
          variant="danger"
          size="lg"
          fullWidth
          onPress={() => router.push('/crew/report')}
          accessibilityLabel="Report an incident"
        />
        <Button
          title="💬 Ask the assistant"
          variant="secondary"
          fullWidth
          onPress={() => router.push('/crew/assistant')}
        />

        {shiftQuery.isPending ? (
          <LoadingView label="Loading your shift…" />
        ) : shiftQuery.isError ? (
          <ErrorView error={shiftQuery.error} onRetry={() => void shiftQuery.refetch()} title="Could not load your shift" />
        ) : !current ? (
          <EmptyState
            emoji="🌙"
            title="No shift right now"
            message="You have no shift scheduled for the rest of today. Pull down to refresh."
          />
        ) : (
          <>
            <ShiftCard current={current} now={now} />
            <PostMap highlightPoiId={current.post?.id ?? null} />
            {tasksQuery.isError ? (
              <ErrorView error={tasksQuery.error} onRetry={() => void tasksQuery.refetch()} title="Could not load tasks" />
            ) : tasksQuery.isPending ? null : (
              <ActiveTaskCard task={active.task} openCount={active.openCount} />
            )}
            <LeadContactCard lead={current.lead} isMe={current.lead?.id === user?.id} />
            <BriefingCard shiftId={current.shift.id} />
          </>
        )}

        <Button title="Sign out" variant="ghost" onPress={() => void signOut()} />
        {isMockMode ? <MockPhaseSwitcher /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
  header: { gap: spacing.xs },
  title: { color: colors.primary },
});
