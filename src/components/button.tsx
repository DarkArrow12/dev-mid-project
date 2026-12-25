import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { colors, space, TOUCH_SIZE, type } from '@/theme/theme';

interface ButtonProps {
  label: string;
  onPress: () => void;
  /** "main" is orange: at most one on a screen. */
  kind?: 'main' | 'quiet';
  /** Shown instead of the label while the app is working, for example "Saving…". */
  busyLabel?: string;
  isBusy?: boolean;
}

/**
 * A busy button stays focusable, because a browser drops the keyboard focus of a disabled one.
 * So the caller must ignore presses while it is busy, as useForm does.
 */
export function Button({
  label,
  onPress,
  kind = 'main',
  busyLabel = label,
  isBusy = false,
}: ButtonProps) {
  return (
    <Pressable
      role="button"
      aria-busy={isBusy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles[kind],
        pressed && !isBusy && styles.pressed,
        pressed && !isBusy && (kind === 'main' ? styles.mainPressed : styles.quietPressed),
      ]}
    >
      {isBusy && <ActivityIndicator color={colors.ink} aria-hidden />}
      <Text style={styles.label}>{isBusy ? busyLabel : label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: TOUCH_SIZE,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.s,
    paddingHorizontal: space.l,
    borderRadius: 10,
    borderWidth: 2,
  },
  main: { backgroundColor: colors.marker, borderColor: colors.marker },
  mainPressed: { backgroundColor: colors.markerPressed, borderColor: colors.markerPressed },
  quiet: { backgroundColor: colors.snow, borderColor: colors.ink },
  quietPressed: { backgroundColor: colors.snowShadow },
  pressed: { transform: [{ scale: 0.98 }] },
  label: { ...type.button, color: colors.ink },
});
