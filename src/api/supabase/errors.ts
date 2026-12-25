import { BackendError } from '../ports';

/** Turns a failed Supabase answer into the app's own error. Status 0 means no answer arrived. */
export function toBackendError(status: number, cause: unknown): BackendError {
  const code = status === 0 || status >= 500 ? 'unavailable' : 'unexpected';
  return new BackendError(code, { cause });
}
