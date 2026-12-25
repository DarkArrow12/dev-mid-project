import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { BackendError } from '../ports';
import type { Database } from './database.types';

export type AppSupabaseClient = SupabaseClient<Database>;

export function createAppClient(): AppSupabaseClient {
  // Expo replaces these two at build time, so they must be written out in full.
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey) {
    throw new BackendError('misconfigured');
  }
  return createClient<Database>(url, publishableKey);
}
