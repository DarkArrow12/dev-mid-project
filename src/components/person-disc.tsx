import { StyleSheet, Text, View } from 'react-native';

import { colors, type } from '@/theme/theme';

interface PersonDiscProps {
  /** Empty: a dashed disc, for someone who isn't here yet. */
  name: string;
  size?: number;
  /** "snow" is you, "ink" is everyone else. */
  tone?: 'ink' | 'snow';
}

/**
 * A round slope sign with a person's first letter. Screen readers skip it, so always write the
 * name next to it.
 */
export function PersonDisc({ name, size = 48, tone = 'ink' }: PersonDiscProps) {
  const letter = firstCharacter(name);
  return (
    <View
      aria-hidden
      style={[
        styles.disc,
        tone === 'ink' ? styles.ink : styles.snow,
        letter === '' && styles.empty,
        { width: size, height: size, borderRadius: size / 2 },
      ]}
    >
      <Text
        style={[
          styles.letter,
          { fontSize: size * 0.5, lineHeight: size * 0.62 },
          tone === 'ink' ? styles.onInk : styles.onSnow,
        ]}
      >
        {letter}
      </Text>
    </View>
  );
}

/** One character as a person sees it. Some, such as 👩‍🚀, are several characters to a computer. */
export function firstCharacter(name: string): string {
  const text = name.trim();
  if (text === '') return '';
  // Some phones don't have Intl.Segmenter. There, a joined emoji shows as its first part.
  const first =
    'Segmenter' in Intl
      ? Array.from(new Intl.Segmenter().segment(text), ({ segment }) => segment)[0]
      : Array.from(text)[0];
  return first.toUpperCase();
}

const styles = StyleSheet.create({
  disc: { alignItems: 'center', justifyContent: 'center', borderWidth: 3 },
  ink: { backgroundColor: colors.ink, borderColor: colors.snow },
  snow: { backgroundColor: colors.snow, borderColor: colors.ink },
  empty: {
    backgroundColor: colors.snowShadow,
    borderColor: colors.inkSoft,
    borderStyle: 'dashed',
    borderWidth: 2,
  },
  letter: { ...type.button, textAlign: 'center' },
  onInk: { color: colors.snow },
  onSnow: { color: colors.ink },
});
