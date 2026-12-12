import type { ChecklistItem } from '@redirect/shared';
import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, minTouch, radius, spacing, typography } from '@/theme';

type Props = {
  items: ChecklistItem[];
  state: Record<string, boolean>;
  onChange: (state: Record<string, boolean>) => void;
  disabled?: boolean;
};

/** Big tappable checklist rows; sends the full state on every change. */
export function CleanupChecklist({ items, state, onChange, disabled }: Props) {
  return (
    <View style={styles.list}>
      {items.map((item) => {
        const checked = state[item.id] === true;
        return (
          <Pressable
            key={item.id}
            disabled={disabled}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => undefined);
              onChange({ ...state, [item.id]: !checked });
            }}
            accessibilityRole="checkbox"
            accessibilityState={{ checked, disabled }}
            style={({ pressed }) => [styles.row, checked && styles.rowChecked, pressed && styles.pressed]}
          >
            <View style={[styles.box, checked && styles.boxChecked]}>
              {checked ? <Text style={styles.tick}>✓</Text> : null}
            </View>
            <Text style={[typography.body, styles.label, checked && styles.labelChecked]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  row: {
    minHeight: minTouch + 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowChecked: { borderColor: colors.success },
  pressed: { backgroundColor: colors.surfaceRaised },
  box: {
    width: 28,
    height: 28,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxChecked: { backgroundColor: colors.success, borderColor: colors.success },
  tick: { color: colors.bg, fontWeight: '900', fontSize: 18 },
  label: { color: colors.text, flex: 1 },
  labelChecked: { color: colors.textMuted, textDecorationLine: 'line-through' },
});
