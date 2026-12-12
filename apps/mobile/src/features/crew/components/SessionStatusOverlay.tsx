// Full-screen loading / error cover shown by the root layout while the session is not ready.
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { useSession } from '@/lib/session';
import { colors, spacing } from '@/theme';

export function SessionStatusOverlay() {
  const { status, errorMessage, retry, signOut } = useSession();

  if (status === 'ready') return null;

  return (
    <View style={styles.overlay}>
      {status === 'loading' ? (
        <ActivityIndicator size="large" color={colors.primary} />
      ) : (
        <View style={styles.error}>
          <EmptyState
            title="Could not load the festival"
            message={errorMessage ?? undefined}
            actionLabel="Try again"
            onAction={retry}
            style={styles.emptyState}
          />
          <Button title="Sign out" variant="ghost" onPress={() => void signOut()} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  error: { alignSelf: 'stretch', gap: spacing.md },
  emptyState: { flex: 0 },
});
