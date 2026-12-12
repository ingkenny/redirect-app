// TEMPORARY stand-in for Maria's <Button /> (src/components/Button.tsx).
// Same props shape, so it can be swapped by changing the import.
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

type Variant = 'primary' | 'secondary' | 'danger';

type Props = {
  title: string;
  onPress: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
};

const backgrounds: Record<Variant, string> = {
  primary: '#7C5CFF',
  secondary: '#2A2A35',
  danger: '#E5484D',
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
      {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.label}>{title}</Text>}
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
  label: { color: '#FFFFFF', fontSize: 17, fontWeight: '600' },
});
