import type { Task } from '@redirect/shared';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { ListItem } from '@/components/ListItem';
import { Overline } from '@/components/Overline';
import { AssigneePicker } from '@/features/crew/components/AssigneePicker';
import { ErrorView } from '@/features/crew/components/ErrorView';
import { LoadingView } from '@/features/crew/components/LoadingView';
import { TeamMemberRow } from '@/features/crew/components/TeamMemberRow';
import { useMyTasks } from '@/features/crew/hooks/useMyTasks';
import { useReassignTask } from '@/features/crew/hooks/useReassignTask';
import { useTeamStatus } from '@/features/crew/hooks/useTeamStatus';
import { getErrorMessage } from '@/lib/errors';
import { useSession } from '@/lib/session';
import { colors, spacing, typography } from '@/theme';

export default function TeamScreen() {
  const { membership } = useSession();
  const team = useTeamStatus();
  const myTasks = useMyTasks();
  const reassign = useReassignTask();
  const [picking, setPicking] = useState<Task | null>(null);

  if (membership?.role !== 'lead' && membership?.role !== 'organizer') {
    return <EmptyState emoji="👥" title="Leads only" message="Only team leads can see the team view." />;
  }
  if (!membership.team_id) return <EmptyState emoji="👥" title="No team" message="You are not leading a team." />;
  if (team.isPending) return <LoadingView label="Loading your team…" />;
  if (team.isError) return <ErrorView error={team.error} onRetry={() => void team.refetch()} title="Could not load your team" />;

  const members = team.data.members.filter((m) => m.profile.id !== membership.user_id);
  const checkedIn = members.filter((m) => m.checked_in).length;
  const openTasks = (myTasks.data ?? []).filter((t) => t.status !== 'done');

  const closePicker = () => {
    setPicking(null);
    reassign.reset();
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={team.isRefetching}
          onRefresh={() => {
            void team.refetch();
            void myTasks.refetch();
          }}
          tintColor={colors.primary}
        />
      }
    >
      <View>
        <Overline color={colors.textMuted}>{team.data.team.name}</Overline>
        <Text style={[typography.title, styles.text]}>
          {checkedIn}/{members.length} checked in
        </Text>
      </View>

      {members.length ? (
        <View>
          {members.map((m) => (
            <TeamMemberRow key={m.profile.id} member={m} />
          ))}
        </View>
      ) : (
        <EmptyState emoji="🫥" title="No members" message="Nobody is on your team yet." />
      )}

      <Overline color={colors.textMuted}>Hand over your tasks</Overline>
      {openTasks.length ? (
        openTasks.map((t) => (
          <ListItem
            key={t.id}
            title={t.title}
            subtitle={t.status === 'in_progress' ? 'In progress' : 'To do'}
            right={<Button title="Reassign" variant="secondary" onPress={() => setPicking(t)} disabled={!members.length} />}
          />
        ))
      ) : (
        <Text style={[typography.body, styles.muted]}>You have no open tasks to hand over.</Text>
      )}

      <AssigneePicker
        task={picking}
        members={members}
        busy={reassign.isPending}
        error={reassign.isError ? getErrorMessage(reassign.error) : null}
        onPick={(userId) => picking && reassign.mutate({ taskId: picking.id, assigneeId: userId }, { onSuccess: closePicker })}
        onClose={closePicker}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl },
  text: { color: colors.text },
  muted: { color: colors.textDim },
});
