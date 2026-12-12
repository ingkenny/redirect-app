import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, hitSlop, minTouch } from '../../../theme';

export type FavoriteStarProps = { active: boolean; onToggle: () => void; label?: string };

export function FavoriteStar({ active, onToggle, label = 'set' }: FavoriteStarProps) {
  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onToggle();
      }}
      hitSlop={hitSlop}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={active ? `Remove ${label} from my schedule` : `Add ${label} to my schedule`}
      style={styles.btn}
    >
      <Text style={[styles.star, { color: active ? colors.accent : colors.textDim }]}>{active ? '★' : '☆'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { width: minTouch, height: minTouch, alignItems: 'center', justifyContent: 'center' },
  star: { fontSize: 28, lineHeight: 32 },
});
