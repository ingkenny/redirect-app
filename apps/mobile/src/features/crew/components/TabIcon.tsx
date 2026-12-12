// Emoji tab icon: no icon font is installed yet, and emoji need no extra dependency.
import { StyleSheet, Text } from 'react-native';

type Props = { emoji: string; focused: boolean };

export function TabIcon({ emoji, focused }: Props) {
  return (
    <Text style={[styles.icon, !focused && styles.unfocused]} accessible={false}>
      {emoji}
    </Text>
  );
}

const styles = StyleSheet.create({
  icon: { fontSize: 22, lineHeight: 26 },
  unfocused: { opacity: 0.5 },
});
