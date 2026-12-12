import * as Haptics from 'expo-haptics';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/EmptyState';
import { CleanupZoneRow } from '@/features/crew/components/CleanupZoneRow';
import { ErrorView } from '@/features/crew/components/ErrorView';
import { LoadingView } from '@/features/crew/components/LoadingView';
import { useCleanupProgress } from '@/features/crew/hooks/useCleanupProgress';
import { getErrorMessage } from '@/lib/errors';
import { useSession } from '@/lib/session';
import { colors, spacing, typography } from '@/theme';

export default function CleanupTeamScreen() {
  const { membership } = useSession();
  const { query, verify } = useCleanupProgress();

  if (membership?.role !== 'lead' && membership?.role !== 'organizer') {
    return <EmptyState emoji="🗂️" title="Leads only" message="Only team leads can verify cleanup zones." />;
  }
  if (query.isPending) return <LoadingView label="Loading cleanup zones…" />;
  if (query.isError) return <ErrorView error={query.error} onRetry={() => void query.refetch()} title="Could not load cleanup zones" />;

  // Zones waiting for verification first.
  const zones = [...query.data.zones].sort(
    (a, b) => Number(b.cleanup_zone.status === 'done') - Number(a.cleanup_zone.status === 'done'),
  );

  return (
    <FlatList
      style={styles.root}
      contentContainerStyle={styles.content}
      data={zones}
      keyExtractor={(z) => z.cleanup_zone.id}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={[typography.display, styles.text]}>{Math.round(query.data.percent_done)}%</Text>
          <Text style={[typography.body, styles.muted]}>of zones clean</Text>
          {verify.isError ? <Text style={[typography.body, styles.error]}>{getErrorMessage(verify.error)}</Text> : null}
        </View>
      }
      renderItem={({ item }) => (
        <CleanupZoneRow
          progress={item}
          verifying={verify.isPending && verify.variables === item.cleanup_zone.id}
          onVerify={() =>
            verify.mutate(item.cleanup_zone.id, {
              onSuccess: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined),
            })
          }
        />
      )}
      ListEmptyComponent={<EmptyState emoji="🧹" title="No cleanup zones" message="The organizers have not planned cleanup yet." />}
      refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={colors.primary} />}
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl },
  header: { alignItems: 'center', marginBottom: spacing.sm },
  text: { color: colors.primary },
  muted: { color: colors.textMuted },
  error: { color: colors.critical },
});
