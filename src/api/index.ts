/** The only door between the app and its backend. To change backends, change this file. */
import type { Backend } from './ports';
import { createSupabaseAccounts } from './supabase/accounts';
import { createAppClient } from './supabase/client';
import { createSupabaseClock } from './supabase/clock';

export * from './ports';

let backend: Backend | undefined;

/** Created on first use, so a missing setting shows up as an error on screen, not a blank page. */
export function getBackend(): Backend {
  if (!backend) {
    // One client for everything, so every part sees the same login.
    const client = createAppClient();
    backend = { clock: createSupabaseClock(client), accounts: createSupabaseAccounts(client) };
  }
  return backend;
}
