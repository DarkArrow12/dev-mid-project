import { StyleSheet, Text, View } from 'react-native';

import { colors, type } from '@/theme/theme';

/** The round "!" next to every problem text, so a problem never depends on seeing red. */
export function ProblemMark() {
  return (
    <View style={styles.mark} aria-hidden>
      <Text style={styles.sign}>!</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.problem,
  },
  sign: { ...type.smallBold, color: colors.snow },
});
