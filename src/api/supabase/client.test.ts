import { createAppClient } from './client';

describe('the app client', () => {
  const saved = { ...process.env };
  beforeEach(() => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'http://backend.test';
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'key';
  });
  afterEach(() => {
    process.env = { ...saved };
    jest.restoreAllMocks();
  });

  function spyOnFetch() {
    return jest.spyOn(globalThis, 'fetch').mockImplementation(async () => {
      return new Response('{}', { status: 400, headers: { 'content-type': 'application/json' } });
    });
  }

  it('does not accept a login hidden in a link, which could swap your account', () => {
    // Only a real web page can show the effect, so this checks the switch itself.
    const { auth } = createAppClient();
    expect(auth).toHaveProperty('detectSessionInUrl', false);
  });

  it('gives a request without a time limit one', async () => {
    const limit = new AbortController().signal;
    const timeout = jest.spyOn(AbortSignal, 'timeout').mockReturnValue(limit);
    const fetch = spyOnFetch();

    await createAppClient().auth.signInWithPassword({ email: 'a@b.c', password: 'x' });

    expect(timeout).toHaveBeenCalledWith(10_000);
    expect(fetch.mock.calls[0][1]?.signal).toBe(limit);
  });

  it('keeps the time limit a request already has', async () => {
    const own = new AbortController().signal;
    const fetch = spyOnFetch();

    await createAppClient().rpc('server_time').abortSignal(own);

    expect(fetch.mock.calls[0][1]?.signal).toBe(own);
  });
});
