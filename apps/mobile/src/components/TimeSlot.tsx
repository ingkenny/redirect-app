import { Text, type StyleProp, type TextStyle } from 'react-native';
import { colors, typography } from '../theme';
import { Separator } from './Separator';

export type TimeSlotProps = {
  /** Already formatted, e.g. "15:00". */
  time: string;
  title: string;
  /** Dim the row (e.g. a set that already ended). */
  muted?: boolean;
  style?: StyleProp<TextStyle>;
};

/** Schedule row text: "15:00 • ARTIST" — time neon green, magenta dot, title white uppercase. */
export function TimeSlot({ time, title, muted = false, style }: TimeSlotProps) {
  return (
    <Text style={[typography.heading, { color: colors.text, opacity: muted ? 0.45 : 1 }, style]} numberOfLines={1}>
      <Text style={{ color: colors.primary }}>{time}</Text>
      <Separator variant="dot" />
      {title}
    </Text>
  );
}
