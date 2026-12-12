// Mock mode only: one tap fills the login form with a demo crew account.
import { mockAccounts } from '@redirect/shared';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { tempColors } from './tempTheme';

type Props = { onPick: (email: string) => void };

export function DemoAccountPicker({ onPick }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Demo accounts (mock mode)</Text>
      <View style={styles.row}>
        {mockAccounts.map((account) => (
          <Pressable
            key={account.email}
            accessibilityRole="button"
            onPress={() => onPick(account.email)}
            style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
          >
            <Text style={styles.chipText}>{account.role}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8, marginTop: 16 },
  title: { color: tempColors.textMuted, fontSize: 13, textAlign: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: tempColors.border,
  },
  pressed: { opacity: 0.6 },
  chipText: { color: tempColors.text, fontSize: 14 },
});
