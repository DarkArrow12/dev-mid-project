import {
  isAuthError,
  isAuthRetryableFetchError,
  isAuthSessionMissingError,
} from '@supabase/supabase-js';

import { BackendError, type BackendErrorCode } from '../ports';

/** The part of a database error that says what went wrong. */
interface DatabaseError {
  code?: string;
  message?: string;
}

/** Turns a failed database request into the app's own error. Status 0 means no answer arrived. */
export function toBackendError(status: number, cause: DatabaseError): BackendError {
  return new BackendError(databaseErrorCode(status, cause), { cause });
}

function databaseErrorCode(status: number, { code, message }: DatabaseError): BackendErrorCode {
  if (status === 0 || status >= 500) return 'unavailable';
  if (status === 429) return 'rate-limited';
  if (status === 401) return 'logged-out';
  // 23514 is "a check constraint said no".
  if (code === '23514' && message?.includes('profiles_display_name_valid')) {
    return 'invalid-display-name';
  }
  return 'unexpected';
}

/** Turns anything thrown or returned by Supabase Auth into the app's own error. */
export function toAuthBackendError(cause: unknown): BackendError {
  if (cause instanceof BackendError) return cause;
  return new BackendError(authErrorCode(cause), { cause });
}

function authErrorCode(error: unknown): BackendErrorCode {
  if (!isAuthError(error)) return 'unexpected';
  if (isAuthSessionMissingError(error)) return 'logged-out';

  const { status = -1, code = '', message } = error;
  if (isAuthRetryableFetchError(error) || status >= 500) return 'unavailable';
  if (status === 429 || code.startsWith('over_')) return 'rate-limited';

  switch (code) {
    case 'invalid_credentials':
      return 'wrong-login';
    case 'user_already_exists':
    case 'email_exists':
      return 'email-taken';
    case 'weak_password':
      return 'weak-password';
    case 'email_address_invalid':
    // A sign-up with a blank email is read as an anonymous sign-up, which is turned off.
    case 'anonymous_provider_disabled':
      return 'invalid-email';
    case 'validation_failed':
      // One code for many problems. Only the message tells them apart.
      if (/missing email or phone/i.test(message)) return 'wrong-login';
      if (/password/i.test(message)) return 'weak-password';
      if (/email address/i.test(message)) return 'invalid-email';
      return 'unexpected';
    case 'bad_jwt':
    case 'no_authorization':
    case 'session_expired':
    case 'refresh_token_not_found':
    case 'refresh_token_already_used':
    case 'user_not_found':
      return 'logged-out';
  }
  return status === 401 ? 'logged-out' : 'unexpected';
}
