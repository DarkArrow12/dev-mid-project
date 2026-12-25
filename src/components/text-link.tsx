import { Link, type Href } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { colors, space, TOUCH_SIZE, type } from '@/theme/theme';

interface TextLinkProps {
  label: string;
  href: Href;
  /**
   * "replace" swaps this page for the other one, "back" returns to a page that is already open.
   * Without it, the other page opens on top.
   */
  move?: 'replace' | 'back';
  /** What it stands on. On the dark sky it gets a border, because it stands there alone. */
  on?: 'snow' | 'sky';
}

export function TextLink({ label, href, move, on = 'snow' }: TextLinkProps) {
  return (
    <Link
      href={href}
      replace={move === 'replace'}
      dismissTo={move === 'back'}
      style={[styles.link, on === 'sky' && styles.linkOnSky]}
    >
      <Text style={[styles.text, on === 'sky' && styles.textOnSky]}>{label}</Text>
    </Link>
  );
}

const styles = StyleSheet.create({
  link: {
    // A line as tall as a button makes the whole area pressable.
    lineHeight: TOUCH_SIZE,
    alignSelf: 'flex-start',
    // Wider than its text for a thumb, while the text stays in line with the page.
    paddingHorizontal: space.xs,
    marginHorizontal: -space.xs,
    borderRadius: 8,
  },
  text: {
    ...type.label,
    lineHeight: TOUCH_SIZE,
    color: colors.ink,
    textDecorationLine: 'underline',
  },
  linkOnSky: {
    paddingHorizontal: space.m,
    marginHorizontal: 0,
    marginBottom: space.m,
    borderWidth: 2,
    borderColor: colors.snow,
    borderRadius: 10,
  },
  textOnSky: { color: colors.snow, textDecorationLine: 'none' },
});
