// Mock mode only: one tap fills the login form with a demo crew account.
import { mockAccounts } from '@redirect/shared';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Overline } from '@/components/Overline';
import { colors, hitSlop, radius, spacing, typography } from '@/theme';

type Props = { onPick: (email: string) => void };

export function DemoAccountPicker({ onPick }: Props) {
  return (
    <View style={styles.container}>
      <Overline color={colors.textDim} style={styles.center}>
        Demo accounts (mock mode)
      </Overline>
      <View style={styles.row}>
        {mockAccounts.map((account) => (
          <Pressable
            key={account.email}
            accessibilityRole="button"
            accessibilityLabel={`Fill in the ${account.role} demo account`}
            hitSlop={hitSlop}
            onPress={() => onPick(account.email)}
            style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
          >
            <Text style={[typography.label, styles.chipText]}>{account.role}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm, marginTop: spacing.lg },
  center: { textAlign: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  pressed: { backgroundColor: colors.surfaceRaised },
  chipText: { color: colors.text },
});
