import { colors } from '../../theme';
import type { PoiKind } from './types';

export type PoiKindMeta = { label: string; glyph: string; color: string };

export const poiKindMeta: Record<PoiKind, PoiKindMeta> = {
  stage: { label: 'Stage', glyph: '🎤', color: colors.accent },
  food: { label: 'Food', glyph: '🍔', color: colors.orange },
  wc: { label: 'WC', glyph: '🚻', color: colors.neutral },
  water: { label: 'Water', glyph: '💧', color: colors.sea },
  medic: { label: 'First aid', glyph: '⛑️', color: colors.critical },
  activation: { label: 'Activation', glyph: '✨', color: colors.yellow },
  info: { label: 'Info', glyph: 'ℹ️', color: colors.info },
  entrance: { label: 'Entrance', glyph: '🎟️', color: colors.success },
  exit: { label: 'Exit', glyph: '🏃', color: colors.primary },
  post: { label: 'Crew post', glyph: '🦺', color: colors.warning },
};

export const allPoiKinds = Object.keys(poiKindMeta) as PoiKind[];

const zonePalette = [colors.pink, colors.sea, colors.orange, colors.yellow, colors.violet, colors.primary];

export function defaultZoneColor(index: number): string {
  return zonePalette[index % zonePalette.length] ?? colors.accent;
}
