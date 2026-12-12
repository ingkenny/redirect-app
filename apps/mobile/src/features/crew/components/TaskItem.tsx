import { formatTime, type Task } from '@redirect/shared';
import { router } from 'expo-router';

import { Badge } from '@/components/Badge';
import { ListItem } from '@/components/ListItem';
import { taskPriorityTone } from '../utils/format';

type Props = { task: Task; locationName: string | null };

export function TaskItem({ task, locationName }: Props) {
  const details = [locationName && `📍 ${locationName}`, task.due_at && `Due ${formatTime(task.due_at)}`]
    .filter(Boolean)
    .join(' · ');

  return (
    <ListItem
      title={task.title}
      subtitle={details || undefined}
      right={task.priority !== 'normal' ? <Badge label={task.priority} tone={taskPriorityTone[task.priority]} /> : undefined}
      onPress={() => router.push({ pathname: '/crew/tasks/[id]', params: { id: task.id } })}
    />
  );
}
