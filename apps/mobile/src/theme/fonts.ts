// App fonts: "Anton" (condensed, ultra-bold) for display/title/heading, "Inter" for body.
import { Anton_400Regular } from '@expo-google-fonts/anton';
import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { useFonts } from 'expo-font';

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
 * Same tuple shape as expo-font's useFonts. On error typography falls back to system fonts.
 */
export function useAppFonts(): [ready: boolean, error: Error | null] {
  const [loaded, error] = useFonts({ Anton_400Regular, Inter_400Regular, Inter_600SemiBold, Inter_700Bold });
  if (loaded) markFontsLoaded();
  return [loaded, error];
}
