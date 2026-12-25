import { createClient } from '@supabase/supabase-js';

import { createSupabaseClock } from './clock';
import type { Database } from './database.types';

/** A real Supabase client whose network answers are fixed. */
function clockAnswering(fetch: () => Promise<Response>) {
  return createSupabaseClock(
    createClient<Database>('http://backend.test', 'key', { global: { fetch } }),
  );
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('the Supabase clock', () => {
  it('returns the server time in milliseconds', async () => {
    const clock = clockAnswering(async () => json(200, '2026-12-25T10:00:00.5+00:00'));
    await expect(clock.getServerTime()).resolves.toBe(1798192800500);
  });

  it('says "unavailable" when the backend cannot be reached', async () => {
    const clock = clockAnswering(async () => {
      throw new TypeError('Failed to fetch');
    });
    await expect(clock.getServerTime()).rejects.toMatchObject({ code: 'unavailable' });
  });

  it('says "unavailable" when the backend is failing', async () => {
    const clock = clockAnswering(async () => json(503, { message: 'upstream down' }));
    await expect(clock.getServerTime()).rejects.toMatchObject({ code: 'unavailable' });
  });

  it('says "unexpected" when the backend refuses the call', async () => {
    const clock = clockAnswering(async () => json(403, { message: 'permission denied' }));
    await expect(clock.getServerTime()).rejects.toMatchObject({ code: 'unexpected' });
  });

  it('says "unexpected" when the answer is not a time', async () => {
    const clock = clockAnswering(async () => json(200, 'soon'));
    await expect(clock.getServerTime()).rejects.toMatchObject({ code: 'unexpected' });
  });
});
