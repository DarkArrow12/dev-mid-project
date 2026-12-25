import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { BackendError } from '../ports';
import type { Database } from './database.types';

export type AppSupabaseClient = SupabaseClient<Database>;

/** No request may hang forever, for example on a weak signal. */
export const TIMEOUT_MS = 10_000;

export function createAppClient(): AppSupabaseClient {
  // Expo replaces these two at build time, so they must be written out in full.
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey) {
    throw new BackendError('misconfigured');
  }
  return createClient<Database>(url, publishableKey, {
    // By default a link can carry a login, so opening one could swap your account for another.
    // We only log in with a password, so links are never trusted.
    auth: { detectSessionInUrl: false },
    global: {
      // Login requests can't be given a limit one by one, so every request gets one here.
      fetch: (input, init) =>
        fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(TIMEOUT_MS) }),
    },
  });
}
