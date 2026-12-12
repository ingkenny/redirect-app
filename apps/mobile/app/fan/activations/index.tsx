import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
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
import { CouponCard } from '../../../src/features/fan/components/CouponCard';
import { useActivateOffer, useCoupons } from '../../../src/features/fan/hooks/useOffers';
import { colors, spacing, typography } from '../../../src/theme';

export default function ActivationsScreen() {
  const now = useNow();
  const { data, isLoading, error, refetch } = useActivations(now);
  const header = useCollapsingHeader();
  const coupons = useCoupons(now).data;
  const activate = useActivateOffer();
  const { width } = useWindowDimensions();
  const brandOf = (id: string) => data?.find((a) => a.id === id)?.brand ?? '';
  const use = (claimId?: string) => claimId && router.push({ pathname: '/fan/activations/coupon/[claimId]', params: { claimId } });
  const couponsHeader = coupons ? (
    <View style={styles.couponWrap}>
      <Text style={[typography.heading, styles.section]}>Offers</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
        {coupons.browse.map(({ offer, claim, state }) => (
          <CouponCard
            key={offer.id} offer={offer} brand={brandOf(offer.activation_id)} state={state} width={Math.min(260, width * 0.7)}
            busy={activate.isPending && activate.variables === offer.id}
            onActivate={() => activate.mutate(offer.id)} onUse={() => use(claim?.id)}
          />
        ))}
      </ScrollView>
      {coupons.mine.length ? (
        <>
          <Text style={[typography.heading, styles.section]}>My coupons</Text>
          <View style={styles.mine}>
            {coupons.mine.map(({ offer, claim, state }) => (
              <CouponCard key={offer.id} offer={offer} brand={brandOf(offer.activation_id)} state={state} onUse={() => use(claim?.id)} />
            ))}
          </View>
        </>
      ) : null}
      <Text style={[typography.heading, styles.section]}>Activations</Text>
    </View>
  ) : undefined;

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
          ListHeaderComponent={couponsHeader}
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
  couponWrap: { gap: spacing.md },
  section: { color: colors.text },
  hRow: { gap: spacing.md, paddingRight: spacing.lg },
  mine: { gap: spacing.md },
  list: { padding: spacing.lg, paddingBottom: 120, gap: spacing.md, flexGrow: 1 },
});
