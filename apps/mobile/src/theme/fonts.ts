// App fonts: "Anton" (condensed, ultra-bold) for display/title/heading, "Inter" for body.
//
// TEMP: the font packages are not installed yet (Rares owns package.json + app/_layout.tsx).
// Once `expo-font`, `@expo-google-fonts/anton` and `@expo-google-fonts/inter` are installed,
// replace the body of useAppFonts() with:
//
//   import { useFonts } from 'expo-font';
//   import { Anton_400Regular } from '@expo-google-fonts/anton';
//   import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
//
//   const [loaded, error] = useFonts({ Anton_400Regular, Inter_400Regular, Inter_600SemiBold, Inter_700Bold });
//   if (loaded) markFontsLoaded();
//   return [loaded, error];
//
// Until then typography uses the system condensed/bold fallback, so nothing breaks.

export const fontFamilies = {
  display: 'Anton_400Regular',
  body: 'Inter_400Regular',
  bodySemiBold: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
} as const;

let fontsLoaded = false;

/** True once the custom fonts are registered. Typography reads this at render time. */
export function areFontsLoaded(): boolean {
  return fontsLoaded;
}

export function markFontsLoaded(): void {
  fontsLoaded = true;
}

/**
 * Call once in app/_layout.tsx and keep the splash screen up until `ready || error`.
 * Same tuple shape as expo-font's useFonts.
 */
export function useAppFonts(): [ready: boolean, error: Error | null] {
  return [true, null];
}
