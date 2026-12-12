// TEMPORARY stand-in for Maria's <Button /> (src/components/Button.tsx).
// Same props shape, so it can be swapped by changing the import.
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { tempColors } from './tempTheme';

type Variant = 'primary' | 'secondary' | 'danger';

type Props = {
  title: string;
  onPress: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
};

const backgrounds: Record<Variant, string> = {
  primary: tempColors.primary,
  secondary: tempColors.border,
  danger: tempColors.danger,
};

export function TempButton({ title, onPress, variant = 'primary', loading, disabled }: Props) {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: backgrounds[variant] },
        (pressed || isDisabled) && styles.dimmed,
      ]}
    >
      {loading ? <ActivityIndicator color={tempColors.text} /> : <Text style={styles.label}>{title}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 56,
    borderRadius: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimmed: { opacity: 0.6 },
  label: { color: tempColors.text, fontSize: 17, fontWeight: '600' },
});
