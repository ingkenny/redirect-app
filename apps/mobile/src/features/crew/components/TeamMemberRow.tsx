import type { TeamMemberStatus } from '@redirect/shared';
import { StyleSheet, View } from 'react-native';

import { Badge } from '@/components/Badge';
import { ListItem } from '@/components/ListItem';
import { spacing } from '@/theme';
import { callPhone } from '../utils/phone';

/** One team member: role, check-in status and open tasks; tap to call. */
export function TeamMemberRow({ member }: { member: TeamMemberStatus }) {
  const { profile, role, current_shift, checked_in, open_tasks } = member;
  const status = checked_in
    ? { label: 'Checked in', tone: 'success' as const }
    : current_shift
      ? { label: 'Not checked in', tone: 'warning' as const }
      : { label: 'Off shift', tone: 'neutral' as const };

  return (
    <ListItem
      title={profile.display_name ?? 'Crew member'}
      subtitle={`${role} · ${open_tasks} open task${open_tasks === 1 ? '' : 's'}${profile.phone ? ' · tap to call' : ''}`}
      right={
        <View style={styles.badges}>
          <Badge label={status.label} tone={status.tone} dot />
        </View>
      }
      onPress={profile.phone ? () => callPhone(profile.phone!) : undefined}
    />
  );
}

const styles = StyleSheet.create({
  badges: { gap: spacing.xs, alignItems: 'flex-end' },
});
