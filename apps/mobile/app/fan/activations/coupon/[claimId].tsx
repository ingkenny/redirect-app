import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { Button } from '../../../../src/components/Button';
import { LoadState } from '../../../../src/features/fan/components/LoadState';
import { useFanEventId } from '../../../../src/features/fan/hooks/useFanEventId';
import { useActivations } from '../../../../src/features/fan/hooks/useActivations';
import { useMyClaims, useOffers, type OfferClaim } from '../../../../src/features/fan/hooks/useOffers';
import { mockOffers } from '../../../../src/features/fan/mocks/offers';
import { colors, radius, spacing, typography } from '../../../../src/theme';

export default function CouponUseScreen() {
  const { claimId } = useLocalSearchParams<{ claimId: string }>();
  const eventId = useFanEventId();
  const qc = useQueryClient();
  const claims = useMyClaims();
  const offers = useOffers();
  const acts = useActivations(Date.now());
  const claim = claims.data?.find((c) => c.id === claimId);
  const offer = offers.data?.find((o) => o.id === claim?.offer_id);
  const brand = acts.data?.find((a) => a.id === offer?.activation_id)?.brand ?? '';
  const redeemed = !!claim?.redeemed_at;

  // TEMP mock: the "seller" validates the code 20 s after this screen opens.
  useEffect(() => {
    if (!claimId || !eventId || redeemed) return;
    return mockOffers.scheduleRedeem(eventId, claimId, (next: OfferClaim) =>
      qc.setQueryData<OfferClaim[]>(['fan', 'claims', eventId], (prev) => prev?.map((c) => (c.id === next.id ? next : c))),
    );
  }, [claimId, eventId, redeemed, qc]);

  if (!claim || !offer) return <LoadState isLoading={claims.isLoading || offers.isLoading} error={claims.error ?? offers.error} />;

  const bg = redeemed ? colors.success : colors.primary;
  return (
    <View style={[styles.root, { backgroundColor: bg }]}>
      <SafeAreaView style={styles.safe}>
        <Text style={[typography.caption, styles.dark]}>{brand.toUpperCase()}</Text>
        <Text style={[typography.heading, styles.dark, styles.center]}>{offer.title}</Text>
        <Text style={[typography.display, styles.dark, styles.value]} adjustsFontSizeToFit numberOfLines={1}>{offer.value_label}</Text>

        {redeemed ? (
          <Animated.View entering={ZoomIn.springify()} style={styles.used}>
            <Text style={styles.usedText}>Used ✓</Text>
          </Animated.View>
        ) : (
          <Animated.View entering={FadeIn} style={styles.codeBox}>
            <Text style={styles.code} adjustsFontSizeToFit numberOfLines={1} accessibilityLabel={`Code ${claim.code.split('').join(' ')}`}>
              {claim.code}
            </Text>
            {/* TODO: QR of the code once react-native-qrcode-svg is added to apps/mobile (owner: Rares). */}
          </Animated.View>
        )}

        <Text style={[typography.body, styles.dark, styles.center]}>
          {redeemed ? 'Enjoy! This coupon has been redeemed.' : 'Show this screen at the stand'}
        </Text>
        <Button title="Done" variant="secondary" onPress={() => router.back()} fullWidth />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, padding: spacing.xl, gap: spacing.lg, alignItems: 'center', justifyContent: 'center' },
  dark: { color: '#0B0620' },
  center: { textAlign: 'center' },
  value: { fontSize: 72, lineHeight: 80, alignSelf: 'stretch', textAlign: 'center' },
  codeBox: { backgroundColor: '#fff', borderRadius: radius.lg, paddingVertical: spacing.xl, paddingHorizontal: spacing.lg, alignSelf: 'stretch', alignItems: 'center' },
  code: { fontSize: 56, fontWeight: '900', letterSpacing: 10, color: '#0B0620', fontVariant: ['tabular-nums'] },
  used: { backgroundColor: '#0B0620', borderRadius: radius.lg, paddingVertical: spacing.xl, paddingHorizontal: spacing.xxl },
  usedText: { fontSize: 44, fontWeight: '900', color: colors.success },
});
