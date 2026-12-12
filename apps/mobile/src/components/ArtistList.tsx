import { Fragment } from 'react';
import { Text, type StyleProp, type TextStyle } from 'react-native';
import { colors, typography } from '../theme';
import { Separator } from './Separator';

export type ArtistListProps = {
  names: string[];
  size?: 'md' | 'lg';
  align?: 'left' | 'center';
  style?: StyleProp<TextStyle>;
};

/** Poster-style lineup line: "ARTIST ONE ▸ ARTIST TWO", names neon green, separators magenta. */
export function ArtistList({ names, size = 'md', align = 'left', style }: ArtistListProps) {
  return (
    <Text
      style={[size === 'lg' ? typography.title : typography.heading, { color: colors.primary, textAlign: align }, style]}
      accessibilityLabel={names.join(', ')}
    >
      {names.map((name, i) => (
        <Fragment key={`${name}-${i}`}>
          {i > 0 && <Separator variant="arrow" />}
          {name}
        </Fragment>
      ))}
    </Text>
  );
}
