import { Platform, type TextStyle } from 'react-native';
import { areFontsLoaded, fontFamilies } from './fonts';

// Poster look: condensed, ultra-bold, UPPERCASE, tight line height for display/title/heading.
// Styles are getters, so they pick the custom font only once it is loaded and otherwise fall
// back to a system condensed bold. Use them at render time (`style={[typography.title, ...]}`),
// not inside StyleSheet.create, so the fallback can switch.

const systemCondensed: TextStyle = Platform.select<TextStyle>({
  ios: { fontFamily: 'AvenirNextCondensed-Heavy', fontWeight: '900' },
  android: { fontFamily: 'sans-serif-condensed', fontWeight: '700' },
  default: { fontWeight: '900' },
});

function display(size: number, lineHeight: number, letterSpacing = 0.3): TextStyle {
  const face: TextStyle = areFontsLoaded()
    ? { fontFamily: fontFamilies.display, fontWeight: 'normal' }
    : systemCondensed;
  return { ...face, fontSize: size, lineHeight, letterSpacing, textTransform: 'uppercase' };
}

function body(size: number, lineHeight: number, weight: 'regular' | 'semibold' | 'bold'): TextStyle {
  if (areFontsLoaded()) {
    const family =
      weight === 'bold' ? fontFamilies.bodyBold : weight === 'semibold' ? fontFamilies.bodySemiBold : fontFamilies.body;
    return { fontFamily: family, fontWeight: 'normal', fontSize: size, lineHeight };
  }
  const fontWeight: TextStyle['fontWeight'] = weight === 'bold' ? '700' : weight === 'semibold' ? '600' : '400';
  return { fontWeight, fontSize: size, lineHeight };
}

export const typography = {
  get display() {
    return display(44, 46, 0.5);
  },
  get title() {
    return display(32, 36);
  },
  get heading() {
    return display(22, 26);
  },
  /** Small uppercase label, e.g. "A-Z ORDER". Color it with colors.primary. */
  get overline() {
    return display(14, 18, 1.5);
  },
  get body() {
    return body(17, 24, 'regular');
  },
  get bodyStrong() {
    return body(17, 24, 'semibold');
  },
  get label() {
    return body(15, 20, 'semibold');
  },
  get caption() {
    return body(13, 18, 'semibold');
  },
  /** Condensed uppercase label for buttons and tags. */
  get buttonLabel() {
    return display(18, 22, 0.8);
  },
} satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;
