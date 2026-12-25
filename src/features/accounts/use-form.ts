import { useEffect, useRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';

import { fieldOfProblem, problemText, toProblemCode, type FieldName } from './problems';

type Problems<Field extends string> = Partial<Record<Field, string>>;

interface FormOptions<Field extends FieldName> {
  /** The fields, in the order they stand on the page, with their first values. */
  initial: Record<Field, string>;
  /** Looks for problems before anything is sent. */
  check: (values: Record<Field, string>) => Problems<Field>;
  send: (values: Record<Field, string>) => Promise<void>;
  /** True while this form's last answer is still on its way, from before the page was reopened. */
  isStillSending?: boolean;
}

/**
 * What the sign-up, log-in and name forms share: what was typed, the problem of each field, and
 * sending only once however often someone presses.
 */
export function useForm<Field extends FieldName>({
  initial,
  check,
  send,
  isStillSending = false,
}: FormOptions<Field>) {
  const [values, setValues] = useState(initial);
  const [problems, setProblems] = useState<Problems<Field>>({});
  const [formProblem, setFormProblem] = useState<string>();
  const [isWaiting, setIsWaiting] = useState(false);
  const isBusy = isWaiting || isStillSending;
  const [isSent, setIsSent] = useState(false);
  // State changes only at the next render, too late for a double press. A ref changes at once.
  const isSending = useRef(false);

  const inputs = useRef<Partial<Record<Field, TextInputInstance | null>>>({});
  const [focusRequest, setFocusRequest] = useState<{ field: Field }>();
  // After the render, so a screen reader finds the problem text already tied to the field.
  useEffect(() => {
    if (focusRequest) inputs.current[focusRequest.field]?.focus();
  }, [focusRequest]);

  const names = Object.keys(initial) as Field[];

  function showProblems(found: Problems<Field>) {
    setProblems(found);
    const first = names.find((name) => found[name] !== undefined);
    if (first) setFocusRequest({ field: first });
    return first !== undefined;
  }

  function showBackendProblem(error: unknown) {
    const code = toProblemCode(error);
    const field = names.find((name) => name === fieldOfProblem[code]);
    if (field) showProblems({ [field]: problemText[code] } as Problems<Field>);
    else setFormProblem(problemText[code]);
  }

  async function submit() {
    if (isSending.current || isStillSending) return;
    setFormProblem(undefined);
    setIsSent(false);
    if (showProblems(check(values))) return;

    isSending.current = true;
    setIsWaiting(true);
    try {
      await send(values);
      setIsSent(true);
    } catch (error) {
      showBackendProblem(error);
    }
    isSending.current = false;
    setIsWaiting(false);
  }

  /** Everything a TextField needs to be part of this form. */
  function field(name: Field) {
    return {
      value: values[name],
      problem: problems[name],
      // Otherwise an answer about the old text could appear under the new text.
      editable: !isBusy,
      onChangeText(text: string) {
        setValues((current) => ({ ...current, [name]: text }));
        setProblems((current) => ({ ...current, [name]: undefined }));
      },
      onSubmitEditing: () => void submit(),
      // Keeps the phone's keyboard open when Enter finds a problem.
      blurOnSubmit: false,
      inputRef(input: TextInputInstance | null) {
        inputs.current[name] = input;
      },
    };
  }

  return { values, field, formProblem, isBusy, isSent, submit: () => void submit() };
}
