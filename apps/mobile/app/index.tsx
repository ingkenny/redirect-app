import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { getErrorMessage } from '@/lib/errors';
import { routes } from '@/lib/routes';
import { useSession } from '@/lib/session';
import { colors, spacing, typography } from '@/theme';

export default function WelcomeScreen() {
  const { signInAnonymously } = useSession();

  // On success the root redirect sends the guest to the fan side.
  const enterAsFan = useMutation({ mutationFn: signInAnonymously });

  return (
    <Screen background="night" edges={['top', 'bottom']} style={styles.content}>
      <View style={styles.header}>
        <Text style={[typography.display, styles.title]}>Redirect</Text>
        <Text style={[typography.body, styles.subtitle]}>Your festival, live.</Text>
      </View>

      <View style={styles.actions}>
        {enterAsFan.isError ? (
          <Text style={[typography.label, styles.error]}>{getErrorMessage(enterAsFan.error)}</Text>
        ) : null}
        <Button
          title="I'm a festival-goer"
          size="lg"
          fullWidth
          onPress={() => enterAsFan.mutate()}
          loading={enterAsFan.isPending}
        />
        <Button
          title="I'm crew"
          variant="secondary"
          size="lg"
          fullWidth
          onPress={() => router.push(routes.login)}
          disabled={enterAsFan.isPending}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { justifyContent: 'space-between' },
  header: { marginTop: spacing.xxxl * 2, gap: spacing.sm },
  title: { color: colors.primary },
  subtitle: { color: colors.textMuted },
  actions: { gap: spacing.md, marginBottom: spacing.xl },
  error: { color: colors.critical, textAlign: 'center' },
});
