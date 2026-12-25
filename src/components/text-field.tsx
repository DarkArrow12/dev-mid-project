import { useId, useRef, useState, type Ref } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';

import { ProblemMark } from '@/components/problem-mark';
import { colors, space, TOUCH_SIZE, type } from '@/theme/theme';

interface TextFieldProps extends Omit<TextInputProps, 'style' | 'secureTextEntry'> {
  label: string;
  /** A short rule that helps before typing. A problem takes its place. */
  hint?: string;
  problem?: string;
  isPassword?: boolean;
  /** Called with the input when it appears, so a form can move the focus to it. */
  inputRef?: (input: TextInputInstance | null) => void;
}

export function TextField({
  label,
  hint,
  problem,
  isPassword = false,
  inputRef,
  onFocus,
  onBlur,
  ...inputProps
}: TextFieldProps) {
  const noteId = useId();
  const input = useRef<TextInputInstance>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const note = problem ?? hint;

  const setInput: Ref<TextInputInstance> = (node) => {
    input.current = node;
    inputRef?.(node);
  };

  return (
    <View style={styles.field}>
      <Text style={styles.label} onPress={() => input.current?.focus()}>
        {label}
      </Text>
      <View
        style={[
          styles.box,
          problem !== undefined && styles.boxWithProblem,
          isFocused && styles.boxWithFocus,
        ]}
      >
        <TextInput
          {...inputProps}
          {...describe(noteId, note, problem !== undefined)}
          ref={setInput}
          aria-label={label}
          secureTextEntry={isPassword && !isPasswordVisible}
          onFocus={(event) => {
            setIsFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            onBlur?.(event);
          }}
          style={styles.input}
        />
        {isPassword && (
          <Pressable
            role="button"
            aria-label={isPasswordVisible ? 'Hide password' : 'Show password'}
            onPress={() => setIsPasswordVisible(!isPasswordVisible)}
            style={styles.toggle}
          >
            <Text style={styles.toggleText}>{isPasswordVisible ? 'Hide' : 'Show'}</Text>
          </Pressable>
        )}
      </View>
      {note !== undefined && (
        <View style={styles.note}>
          {problem !== undefined && <ProblemMark />}
          <Text nativeID={noteId} style={problem === undefined ? styles.hint : styles.problem}>
            {note}
          </Text>
        </View>
      )}
    </View>
  );
}

/**
 * Makes a screen reader read the note together with the field. Browsers use the aria-* props,
 * phones use accessibilityHint. Each ignores the other.
 */
function describe(noteId: string, note: string | undefined, isInvalid: boolean) {
  return {
    'aria-invalid': isInvalid,
    'aria-describedby': note === undefined ? undefined : noteId,
    accessibilityHint: note,
  };
}

const styles = StyleSheet.create({
  field: { gap: space.xs + 2 },
  label: { ...type.label, color: colors.ink, alignSelf: 'flex-start' },
  box: {
    flexDirection: 'row',
    minHeight: TOUCH_SIZE,
    borderWidth: 2,
    borderColor: colors.inkSoft,
    borderRadius: 10,
    backgroundColor: colors.snow,
  },
  boxWithProblem: { borderColor: colors.problem },
  boxWithFocus: { outlineWidth: 3, outlineStyle: 'solid', outlineColor: colors.ink },
  input: {
    ...type.body,
    flex: 1,
    minWidth: 0,
    paddingHorizontal: space.m,
    color: colors.ink,
    borderRadius: 8,
  },
  toggle: { minWidth: 72, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  toggleText: { ...type.smallBold, color: colors.ink, textDecorationLine: 'underline' },
  note: { flexDirection: 'row', gap: space.s },
  hint: { ...type.small, flex: 1, color: colors.inkSoft },
  problem: { ...type.smallBold, flex: 1, color: colors.problem },
});
