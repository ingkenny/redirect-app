import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { router } from 'expo-router';
import { Badge } from '../../../src/components/Badge';
import { EmptyState } from '../../../src/components/EmptyState';
import { ParticleField } from '../../../src/components/ParticleField';
import { StaggerItem } from '../../../src/components/StaggerItem';
import { useCollapsingHeader } from '../../../src/features/fan/hooks/useCollapsingHeader';
import { ActivationCard } from '../../../src/features/fan/components/ActivationCard';
import { FanHeader } from '../../../src/features/fan/components/FanHeader';
import { LoadState } from '../../../src/features/fan/components/LoadState';
import { activationState, useActivations } from '../../../src/features/fan/hooks/useActivations';
import { useNow } from '../../../src/features/fan/hooks/useNow';
import { colors, spacing } from '../../../src/theme';

export default function ActivationsScreen() {
  const now = useNow();
  const { data, isLoading, error, refetch } = useActivations(now);
  const header = useCollapsingHeader();

  return (
    <View style={styles.root}>
      <ParticleField scrollY={header.scrollY} />
      <FanHeader title="Activations" right={<Badge label="Live queues" tone="success" dot />} collapse={header} />
      {!data ? (
        <LoadState isLoading={isLoading} error={error} onRetry={refetch} />
      ) : (
        <Animated.FlatList
          onScroll={header.scrollHandler}
          scrollEventThrottle={16}
          data={data}
          keyExtractor={(a) => a.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<EmptyState emoji="🎁" title="No activations yet" message="Brand experiences show up here." />}
          renderItem={({ item, index }) => (
            <StaggerItem index={index}>
            <ActivationCard
              activation={item}
              state={activationState(item, now)}
              onPress={() => router.push({ pathname: '/fan/activations/[id]', params: { id: item.id } })}
            />
            </StaggerItem>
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
