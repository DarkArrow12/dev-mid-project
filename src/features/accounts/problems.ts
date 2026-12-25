import { BackendError, type BackendErrorCode } from '@/api';
import {
  DISPLAY_NAME_MAX_LENGTH,
  parseDisplayName,
  type DisplayNameProblem,
} from '@/core/display-name';

export type FieldName = 'displayName' | 'email' | 'password';

/** Every text about something that went wrong is in this file. Each one says what to do next. */
export const problemText: Record<BackendErrorCode, string> = {
  unavailable: "We can't reach the server. Check your connection and try again.",
  'rate-limited': 'Too many tries in a short time. Wait a minute, then try again.',
  misconfigured:
    'The app is missing its settings on this computer. Run "npm run setup" in the project folder, then start the app again.',
  'wrong-login': "This email and password don't match. Check both and try again.",
  'email-taken': 'This email already has an account. Log in, or use another email.',
  'invalid-email': 'Enter a full email address, like name@example.com.',
  'weak-password': 'This password is too easy to guess. Choose a longer or less common one.',
  'invalid-display-name': "This name can't be used. Try it with only letters, numbers and spaces.",
  'logged-out': 'Your login has ended. Log out, then log in again.',
  unexpected: 'Something went wrong on our side. Try again in a moment.',
};

/** The field that a backend problem belongs to. The others belong to the whole form. */
export const fieldOfProblem: Partial<Record<BackendErrorCode, FieldName>> = {
  'email-taken': 'email',
  'invalid-email': 'email',
  'weak-password': 'password',
  'invalid-display-name': 'displayName',
};

const displayNameText: Record<DisplayNameProblem, string> = {
  empty: 'Enter a name.',
  'too-long': `Use ${DISPLAY_NAME_MAX_LENGTH} characters or fewer.`,
  'invalid-characters':
    'This name has an invisible character in it. Delete the name and type it again.',
};

export const MIN_PASSWORD_LENGTH = 8;

export function checkDisplayName(typed: string): string | undefined {
  const parsed = parseDisplayName(typed);
  return parsed.ok ? undefined : displayNameText[parsed.reason];
}

/** The name as it is saved, without extra spaces. Call it only after checkDisplayName. */
export function cleanDisplayName(typed: string): string {
  const parsed = parseDisplayName(typed);
  return parsed.ok ? parsed.name : typed;
}

export function checkEmail(typed: string): string | undefined {
  return typed.trim() === '' ? 'Enter your email.' : undefined;
}

export function checkNewPassword(typed: string): string | undefined {
  return typed.length < MIN_PASSWORD_LENGTH
    ? `Use ${MIN_PASSWORD_LENGTH} or more characters.`
    : undefined;
}

export function checkPassword(typed: string): string | undefined {
  return typed === '' ? 'Enter your password.' : undefined;
}

export function toProblemCode(error: unknown): BackendErrorCode {
  if (error instanceof BackendError) return error.code;
  // Not from the backend, so it's a mistake in our code. The person sees a general text.
  console.error(error);
  return 'unexpected';
}
