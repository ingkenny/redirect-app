import { ScrollView, StyleSheet } from 'react-native';
import type { Poi } from '@redirect/shared';
import { colors, spacing } from '../../../theme';
import { FilterChip } from './FilterChip';

export type WhereAmI = { kind: 'stage'; poiId: string } | { kind: 'map' };

export type WhereAmIPickerProps = {
  stages: Poi[];
  value: WhereAmI | undefined;
  onChange: (value: WhereAmI) => void;
};

/** "Where are you?" chips: one per stage + "Pick on map". */
export function WhereAmIPicker({ stages, value, onChange }: WhereAmIPickerProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {stages.map((s) => (
        <FilterChip
          key={s.id}
          label={s.name}
          active={value?.kind === 'stage' && value.poiId === s.id}
          onPress={() => onChange({ kind: 'stage', poiId: s.id })}
        />
      ))}
      <FilterChip label="📍 Pick on map" color={colors.sea} active={value?.kind === 'map'} onPress={() => onChange({ kind: 'map' })} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm, paddingVertical: spacing.xs },
});
