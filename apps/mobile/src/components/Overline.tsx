import { Text, type StyleProp, type TextStyle } from 'react-native';
import { colors, typography } from '../theme';

export type OverlineProps = {
  children: string;
  color?: string;
  style?: StyleProp<TextStyle>;
};

/** Small uppercase neon label above a heading, e.g. "A-Z ORDER". */
export function Overline({ children, color = colors.primary, style }: OverlineProps) {
  return <Text style={[typography.overline, { color }, style]}>{children}</Text>;
}
