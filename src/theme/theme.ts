/**
 * The look of the app in one place: French ski slope signs at dusk.
 * Screens use these names and never write a colour, a font or a size themselves.
 */
import { Platform, type TextStyle } from 'react-native';

export const colors = {
  snow: '#FFFFFF',
  snowShadow: '#E6EEF5',
  /** Text on snow, and the evening sky. */
  ink: '#12263F',
  /** Quieter text. Still 7:1 on snow, because people read this in the sun. */
  inkSoft: '#44566C',
  /** Mountains far away in the evening sky. */
  ridge: '#28425F',

  /** Slope marker poles. Only for the main action, and later for "live". Text on it is always ink. */
  marker: '#FF6A13',
  markerPressed: '#FF8A45',

  /** On the mountain these mean difficulty and nothing else. */
  slopeGreen: '#1E8A4C',
  slopeBlue: '#0B62C4',
  slopeRed: '#D3202E',

  /**
   * The same red as slopeRed. Red for a problem is what people expect, so forms use it, always
   * with a "!" mark and words. Never use it for a problem on the map.
   */
  problem: '#D3202E',
} as const;

export const space = { xs: 4, s: 8, m: 16, l: 24, xl: 32, xxl: 48 } as const;

/** Big enough for a thumb in a glove. */
export const TOUCH_SIZE = 56;

type FontName = 'Barlow_500Medium' | 'Barlow_700Bold' | 'BarlowSemiCondensed_700Bold';

/**
 * Barlow has no Hebrew letters. On the web, the browser takes them from the next font in the list,
 * and fontWeight makes those letters bold too. Phones pick a replacement by themselves.
 */
function font(name: FontName, fontWeight: TextStyle['fontWeight']): TextStyle {
  if (Platform.OS !== 'web') return { fontFamily: name };
  return { fontFamily: `${name}, system-ui, sans-serif`, fontWeight };
}

const medium = font('Barlow_500Medium', '500');
const bold = font('Barlow_700Bold', '700');
const sign = font('BarlowSemiCondensed_700Bold', '700');

export const type = {
  hero: { ...sign, fontSize: 40, lineHeight: 42 },
  heroRoomy: { ...sign, fontSize: 60, lineHeight: 62 },
  title: { ...sign, fontSize: 28, lineHeight: 32 },
  button: { ...sign, fontSize: 21, lineHeight: 26 },
  label: { ...bold, fontSize: 17, lineHeight: 22 },
  body: { ...medium, fontSize: 18, lineHeight: 26 },
  small: { ...medium, fontSize: 16, lineHeight: 22 },
  smallBold: { ...bold, fontSize: 16, lineHeight: 22 },
} as const satisfies Record<string, TextStyle>;
