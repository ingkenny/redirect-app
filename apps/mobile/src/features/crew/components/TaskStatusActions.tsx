import type { Task, TaskStatus } from '@redirect/shared';
import { StyleSheet, Text, View } from 'react-native';

import { Button, type ButtonVariant } from '@/components/Button';
import { getErrorMessage } from '@/lib/errors';
import { colors, spacing, typography } from '@/theme';
import { useUpdateTaskStatus } from '../hooks/useUpdateTaskStatus';

type Action = { label: string; to: TaskStatus; variant: ButtonVariant };

const ACTIONS: Record<TaskStatus, Action[]> = {
  todo: [
    { label: 'Start task', to: 'in_progress', variant: 'primary' },
    { label: 'Mark done', to: 'done', variant: 'secondary' },
  ],
  in_progress: [
    { label: 'Mark done', to: 'done', variant: 'primary' },
    { label: 'Back to to-do', to: 'todo', variant: 'ghost' },
  ],
  done: [{ label: 'Reopen', to: 'todo', variant: 'secondary' }],
};

export function TaskStatusActions({ task }: { task: Task }) {
  const update = useUpdateTaskStatus();
  const pendingTo = update.isPending ? update.variables?.status : undefined;

  return (
    <View style={styles.wrap}>
      {ACTIONS[task.status].map((action) => (
        <Button
          key={action.to}
          title={action.label}
          variant={action.variant}
          size={action.variant === 'primary' ? 'lg' : 'md'}
          fullWidth
          loading={pendingTo === action.to}
          disabled={update.isPending}
          onPress={() => update.mutate({ taskId: task.id, status: action.to })}
        />
      ))}
      {update.isError ? (
        <Text style={[typography.label, styles.error]}>{getErrorMessage(update.error)}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  error: { color: colors.critical },
});
