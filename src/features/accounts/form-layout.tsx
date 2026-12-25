import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, space, type } from '@/theme/theme';

/** A real form in the browser, so password managers recognise it and offer to save. */
export function FormLayout({ children }: { children: ReactNode }) {
  return (
    <View role="form" style={styles.form}>
      {children}
    </View>
  );
}

/** The line under a form that leads from log-in to sign-up, or back. */
export function OtherWayIn({ question, children }: { question: string; children: ReactNode }) {
  return (
    <View style={styles.otherWayIn}>
      <Text style={styles.question}>{question}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: space.m + space.xs },
  otherWayIn: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.m },
  question: { ...type.body, color: colors.inkSoft },
});
