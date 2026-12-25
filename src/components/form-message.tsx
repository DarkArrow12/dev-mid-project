import { StyleSheet, Text, View } from 'react-native';

import { ProblemMark } from '@/components/problem-mark';
import { colors, space, type } from '@/theme/theme';

/** A problem that belongs to the whole form or page. Screen readers read it out when it appears. */
export function FormMessage({ text }: { text: string }) {
  return (
    <View accessible role="alert" style={styles.message}>
      <ProblemMark />
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  message: {
    flexDirection: 'row',
    gap: space.s,
    padding: space.m,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.problem,
    backgroundColor: colors.snow,
  },
  text: { ...type.small, flex: 1, color: colors.ink },
});
