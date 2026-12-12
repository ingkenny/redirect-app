import { Text, type StyleProp, type TextStyle } from 'react-native';
import { colors } from '../theme';

export type SeparatorProps = {
  /** 'arrow' = ▸ between artist names, 'dot' = • between time and artist. */
  variant?: 'arrow' | 'dot';
  style?: StyleProp<TextStyle>;
};

/** Magenta separator glyph. Nest it inside a <Text> so it inherits size and line height. */
export function Separator({ variant = 'arrow', style }: SeparatorProps) {
  return (
    <Text style={[{ color: colors.accent }, style]} accessible={false}>
      {variant === 'arrow' ? '  ▸  ' : '  •  '}
    </Text>
  );
}
