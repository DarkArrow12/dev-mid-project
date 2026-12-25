import { Barlow_500Medium } from '@expo-google-fonts/barlow/500Medium';
import { Barlow_700Bold } from '@expo-google-fonts/barlow/700Bold';
import { BarlowSemiCondensed_700Bold } from '@expo-google-fonts/barlow-semi-condensed/700Bold';
import { useFonts } from 'expo-font';

/** True once the fonts are in, or failed to load: then the app opens with the system font. */
export function useAppFonts(): boolean {
  const [areLoaded, error] = useFonts({
    Barlow_500Medium,
    Barlow_700Bold,
    BarlowSemiCondensed_700Bold,
  });
  return areLoaded || error !== null;
}
