// PLACEHOLDER until step 5: shows the session so sign-in and redirects can be tested.
import { useMutation } from '@tanstack/react-query';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { useEventPhase } from '@/lib/phase';
import { useSession } from '@/lib/session';
import { colors, spacing, typography } from '@/theme';

export default function NowScreen() {
  const { user, membership, event, signOut } = useSession();
  const phase = useEventPhase();
  const logout = useMutation({ mutationFn: signOut });

  return (
    <Screen edges={['top', 'bottom']} style={styles.content}>
      <View style={styles.info}>
        <Text style={[typography.title, styles.title]}>{event?.name ?? 'Festival'}</Text>
        <Text style={[typography.body, styles.line]}>Signed in as {user?.email ?? 'guest crew'}</Text>
        <Text style={[typography.body, styles.line]}>Role: {membership?.role ?? '-'}</Text>
        <Text style={[typography.body, styles.line]}>Phase: {phase}</Text>
      </View>
      <Button
        title="Sign out"
        variant="secondary"
        fullWidth
        onPress={() => logout.mutate()}
        loading={logout.isPending}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { justifyContent: 'space-between' },
  info: { gap: spacing.sm, marginTop: spacing.xl },
  title: { color: colors.primary },
  line: { color: colors.textMuted },
});
