import { StyleSheet, Text, View } from 'react-native';
import { format } from 'date-fns';
import { Badge } from '../../../components/Badge';
import { Button } from '../../../components/Button';
import { colors, radius, spacing, typography } from '../../../theme';
import type { CouponState, Offer } from '../hooks/useOffers';

export type CouponCardProps = {
  offer: Offer;
  brand: string;
  state: CouponState;
  width?: number;
  onActivate?: () => void;
  onUse?: () => void;
  busy?: boolean;
};

const NOTCH = 20;

/** Ticket-style coupon: big value on the left, perforated edge, details + action on the right. */
export function CouponCard({ offer, brand, state, width, onActivate, onUse, busy }: CouponCardProps) {
  const valid = (v?: string) => !!v && !Number.isNaN(new Date(v).getTime());
  const dim = state === 'used' || state === 'expired';
  const window = valid(offer.starts_at) && valid(offer.ends_at) ? `Today ${format(new Date(offer.starts_at), 'HH:mm')}–${format(new Date(offer.ends_at), 'HH:mm')}` : '';
  return (
    <View style={[styles.card, width ? { width } : null, dim && styles.dim]}>
      <View style={styles.top}>
        <Text style={[typography.display, styles.value, dim && { color: colors.textDim }]} numberOfLines={1} adjustsFontSizeToFit>
          {offer.value_label ?? ''}
        </Text>
        {state === 'activated' ? <Badge label="Activated" tone="success" dot /> : null}
        {state === 'used' ? <Badge label="Used" /> : null}
        {state === 'expired' ? <Badge label="Expired" tone="warning" /> : null}
      </View>

      <View style={styles.perf}>
        <View style={[styles.notch, styles.notchL]} />
        <View style={styles.dash} />
        <View style={[styles.notch, styles.notchR]} />
      </View>

      <View style={styles.bottom}>
        <Text style={[typography.caption, { color: colors.accent }]}>{brand.toUpperCase()}</Text>
        <Text style={[typography.heading, { color: colors.text }]} numberOfLines={2}>{offer.title ?? ''}</Text>
        <Text style={[typography.caption, { color: colors.textMuted }]}>{window}</Text>
        {state === 'available' ? <Button title="Activate" onPress={onActivate} loading={busy} /> : null}
        {state === 'activated' ? <Button title="Use" onPress={onUse} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surfaceRaised, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  dim: { opacity: 0.55 },
  top: { padding: spacing.lg, paddingBottom: spacing.md, gap: spacing.sm, alignItems: 'flex-start' },
  value: { color: colors.primary, paddingTop: 4 },
  perf: { height: NOTCH, justifyContent: 'center' },
  dash: { borderTopWidth: 2, borderStyle: 'dashed', borderColor: colors.border, marginHorizontal: NOTCH },
  notch: { position: 'absolute', width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2, backgroundColor: colors.bg, top: 0 },
  notchL: { left: -NOTCH / 2 },
  notchR: { right: -NOTCH / 2 },
  bottom: { padding: spacing.lg, paddingTop: spacing.md, gap: spacing.xs },
});
