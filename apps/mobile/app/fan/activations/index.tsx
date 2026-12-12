import { FlatList, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Badge } from '../../../src/components/Badge';
import { EmptyState } from '../../../src/components/EmptyState';
import { ActivationCard } from '../../../src/features/fan/components/ActivationCard';
import { FanHeader } from '../../../src/features/fan/components/FanHeader';
import { LoadState } from '../../../src/features/fan/components/LoadState';
import { activationState, useActivations } from '../../../src/features/fan/hooks/useActivations';
import { useNow } from '../../../src/features/fan/hooks/useNow';
import { colors, spacing } from '../../../src/theme';

export default function ActivationsScreen() {
  const now = useNow();
  const { data, isLoading, error, refetch } = useActivations(now);

  return (
    <View style={styles.root}>
      <FanHeader title="Activations" right={<Badge label="Live queues" tone="success" dot />} />
      {!data ? (
        <LoadState isLoading={isLoading} error={error} onRetry={refetch} />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(a) => a.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<EmptyState emoji="🎁" title="No activations yet" message="Brand experiences show up here." />}
          renderItem={({ item }) => (
            <ActivationCard
              activation={item}
              state={activationState(item, now)}
              onPress={() => router.push({ pathname: '/fan/activations/[id]', params: { id: item.id } })}
            />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  list: { padding: spacing.lg, paddingBottom: 120, gap: spacing.md, flexGrow: 1 },
});
