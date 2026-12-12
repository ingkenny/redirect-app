import { ScrollView, StyleSheet } from 'react-native';
import type { Poi } from '@redirect/shared';
import { spacing } from '../../../theme';
import { FilterChip } from './FilterChip';

export type StageFilterProps = {
  stages: Poi[];
  /** null = all stages */
  value: string | null;
  onChange: (stageId: string | null) => void;
};

export function StageFilter({ stages, value, onChange }: StageFilterProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} style={styles.noGrow}>
      <FilterChip label="All stages" active={value === null} onPress={() => onChange(null)} />
      {stages.map((s) => (
        <FilterChip key={s.id} label={s.name} active={value === s.id} onPress={() => onChange(value === s.id ? null : s.id)} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  noGrow: { flexGrow: 0 },
});
