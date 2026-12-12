import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { EmptyState } from '../../../components/EmptyState';
import { colors, spacing } from '../../../theme';

export type LoadStateProps = { isLoading: boolean; error: Error | null; onRetry?: () => void };

/** Loading spinner or error message for a fan screen. Render the content when it returns null. */
export function LoadState({ isLoading, error, onRetry }: LoadStateProps) {
  if (error) {
    return (
      <EmptyState emoji="📡" title="Could not load this" message={error.message || 'Check your connection and try again.'} actionLabel={onRetry ? 'Try again' : undefined} onAction={onRetry} />
    );
  }
  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }
  return null;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xxl },
});
