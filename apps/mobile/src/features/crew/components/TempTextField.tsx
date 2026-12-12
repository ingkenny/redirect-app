// TEMPORARY labelled text input until Maria's design system has one.
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { tempColors } from './tempTheme';

type Props = TextInputProps & { label: string };

export function TempTextField({ label, style, ...inputProps }: Props) {
  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={tempColors.textMuted}
        style={[styles.input, style]}
        {...inputProps}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  label: { color: tempColors.textMuted, fontSize: 14, fontWeight: '600' },
  input: {
    minHeight: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: tempColors.border,
    backgroundColor: tempColors.surface,
    color: tempColors.text,
    fontSize: 17,
    paddingHorizontal: 14,
  },
});
