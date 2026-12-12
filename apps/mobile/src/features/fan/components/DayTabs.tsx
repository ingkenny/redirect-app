import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../../../theme';

export type DayTab = { key: string; label: string; sublabel?: string };

export type DayTabsProps = {
  days: DayTab[];
  value: string;
  onChange: (key: string) => void;
};

/** Segmented day switcher ("Day 1 / Fri 11 Dec"). */
export function DayTabs({ days, value, onChange }: DayTabsProps) {
  return (
    <View style={styles.row} accessibilityRole="tablist">
      {days.map((d) => {
        const active = d.key === value;
        return (
          <Pressable
            key={d.key}
            onPress={() => onChange(d.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[styles.tab, active && styles.active]}
          >
            <Text style={[typography.heading, { color: active ? colors.onPrimary : colors.text }]}>{d.label}</Text>
            {d.sublabel ? (
              <Text style={[typography.caption, { color: active ? colors.onPrimary : colors.textMuted }]}>{d.sublabel}</Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.xs,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tab: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md },
  active: { backgroundColor: colors.primary },
});
