import { router } from 'expo-router';
import { FlatList, RefreshControl, StyleSheet } from 'react-native';

import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { AlertBanner } from '@/features/crew/components/AlertBanner';
import { ErrorView } from '@/features/crew/components/ErrorView';
import { LoadingView } from '@/features/crew/components/LoadingView';
import { useAlerts } from '@/features/crew/hooks/useAlerts';
import { useCrewAlertsContext } from '@/features/crew/hooks/CrewAlertsContext';
import { makeTestCriticalAlert } from '@/features/crew/utils/alerts';
import { isMockMode } from '@/lib/api';
import { useSession } from '@/lib/session';
import { colors, spacing } from '@/theme';

export default function AlertsScreen() {
  const { eventId } = useSession();
  const alerts = useAlerts();
  const { handleAlert } = useCrewAlertsContext();

  const testButton =
    isMockMode && eventId ? (
      <Button
        title="⚠️ Test critical alert (mock)"
        variant="ghost"
        onPress={() => handleAlert(makeTestCriticalAlert(eventId))}
      />
    ) : undefined;

  if (alerts.isPending) return <LoadingView label="Loading alerts…" />;
  if (alerts.isError) {
    return <ErrorView error={alerts.error} onRetry={() => void alerts.refetch()} title="Could not load alerts" />;
  }

  return (
    <FlatList
      style={styles.root}
      contentContainerStyle={styles.content}
      data={alerts.data}
      keyExtractor={(a) => a.id}
      renderItem={({ item }) => (
        <AlertBanner
          alert={item}
          onPress={
            item.priority === 'critical'
              ? () => router.push({ pathname: '/critical-alert', params: { id: item.id } })
              : undefined
          }
        />
      )}
      ListHeaderComponent={testButton}
      ListEmptyComponent={
        <EmptyState emoji="📣" title="No alerts" message="Alerts from organizers and your team lead will show up here." />
      }
      refreshControl={
        <RefreshControl refreshing={alerts.isRefetching} onRefresh={() => void alerts.refetch()} tintColor={colors.primary} />
      }
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md },
});
