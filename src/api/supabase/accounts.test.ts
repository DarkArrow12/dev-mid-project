import { createClient } from '@supabase/supabase-js';

import type { Session } from '../ports';
import { createSupabaseAccounts } from './accounts';
import type { Database } from './database.types';

type Answer = (url: URL, init?: RequestInit) => Response | Promise<Response>;

/** A real Supabase client whose network answers are fixed. */
function accountsAnswering(answer: Answer) {
  const sent: string[] = [];
  const client = createClient<Database>('http://backend.test', 'key', {
    auth: { autoRefreshToken: false },
    global: {
      fetch: async (input, init) => {
        const url = new URL(String(input));
        sent.push(`${init?.method} ${url.pathname}${url.search}`);
        return answer(url, init);
      },
    },
  });
  return { accounts: createSupabaseAccounts(client), client, sent };
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'x-supabase-api-version': '2024-01-01' },
  });
}

function offline(): never {
  throw new TypeError('Failed to fetch');
}

const USER = { id: 'user-1', email: 'dana@example.com' };
const CREDENTIALS = { email: 'dana@example.com', password: 'correct-horse' };
const NEW_ACCOUNT = { ...CREDENTIALS, displayName: 'Dana' };

function tokens(expiresIn = 3600, refreshToken = 'refresh-1') {
  return {
    access_token: `access-for-${refreshToken}`,
    refresh_token: refreshToken,
    token_type: 'bearer',
    expires_in: expiresIn,
    expires_at: Math.floor(Date.now() / 1000) + expiresIn,
    user: USER,
  };
}

/** Logs in normally, then lets `after` answer everything that follows. */
async function loggedIn(after: Answer, expiresIn?: number) {
  let done = false;
  const made = accountsAnswering((url, init) =>
    done ? after(url, init) : json(200, tokens(expiresIn)),
  );
  await made.accounts.logIn(CREDENTIALS);
  done = true;
  made.sent.length = 0;
  return made;
}

/** Lets the listeners' first call, which happens in the background, arrive. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('errors from logging in and signing up', () => {
  it.each([
    [400, 'invalid_credentials', 'Invalid login credentials', 'wrong-login'],
    [400, 'validation_failed', 'missing email or phone', 'wrong-login'],
    [429, 'over_request_rate_limit', 'Too many requests', 'rate-limited'],
    [500, 'unexpected_failure', 'Database error', 'unavailable'],
    [503, 'x', 'upstream down', 'unavailable'],
    [522, 'x', 'timed out', 'unavailable'],
    [400, 'something_new', 'no idea', 'unexpected'],
  ])('logIn: %i %s (%s) is "%s"', async (status, code, message, expected) => {
    const { accounts } = accountsAnswering(() => json(status, { code, message }));
    await expect(accounts.logIn(CREDENTIALS)).rejects.toMatchObject({
      name: 'BackendError',
      code: expected,
    });
  });

  it.each([
    [422, 'user_already_exists', 'User already registered', 'email-taken'],
    [422, 'email_exists', 'Email exists', 'email-taken'],
    [422, 'weak_password', 'Password should be at least 8 characters.', 'weak-password'],
    [400, 'validation_failed', 'Password cannot be longer than 72 characters', 'weak-password'],
    [400, 'validation_failed', 'Signup requires a valid password', 'weak-password'],
    [400, 'validation_failed', 'Unable to validate email address: invalid format', 'invalid-email'],
    [400, 'validation_failed', 'An email address is too long', 'invalid-email'],
    [400, 'email_address_invalid', 'Email address is invalid', 'invalid-email'],
    [422, 'anonymous_provider_disabled', 'Anonymous sign-ins are disabled', 'invalid-email'],
    [429, 'over_email_send_rate_limit', 'Too many emails', 'rate-limited'],
    [400, 'over_request_rate_limit', 'Too many requests', 'rate-limited'],
    [400, 'validation_failed', 'Something else is wrong', 'unexpected'],
  ])('signUp: %i %s (%s) is "%s"', async (status, code, message, expected) => {
    const { accounts } = accountsAnswering(() => json(status, { code, message }));
    await expect(accounts.signUp(NEW_ACCOUNT)).rejects.toMatchObject({
      name: 'BackendError',
      code: expected,
    });
  });

  it('says "unavailable" when the backend cannot be reached', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const { accounts } = accountsAnswering(offline);
    await expect(accounts.logIn(CREDENTIALS)).rejects.toMatchObject({ code: 'unavailable' });
    await expect(accounts.signUp(NEW_ACCOUNT)).rejects.toMatchObject({ code: 'unavailable' });
  });

  it('sends the display name with a new account', async () => {
    let body: unknown;
    const { accounts } = accountsAnswering((url, init) => {
      body = JSON.parse(String(init?.body));
      return json(200, tokens());
    });
    await accounts.signUp(NEW_ACCOUNT);
    expect(body).toMatchObject({ ...CREDENTIALS, data: { display_name: 'Dana' } });
  });

  it('refuses a sign-up that does not log in, which means email confirmation is on', async () => {
    const { accounts } = accountsAnswering(() => json(200, USER));
    await expect(accounts.signUp(NEW_ACCOUNT)).rejects.toMatchObject({ code: 'unexpected' });
  });
});

describe('the own profile', () => {
  const ROW = { id: 'user-1', display_name: 'Dana' };

  it('asks only for the own row', async () => {
    const { accounts, sent } = await loggedIn(() => json(200, [ROW]));
    await expect(accounts.getOwnProfile(USER.id)).resolves.toEqual({
      userId: 'user-1',
      displayName: 'Dana',
    });
    expect(sent).toEqual(['GET /rest/v1/profiles?select=id%2Cdisplay_name&id=eq.user-1']);
  });

  it('changes only the own row and returns what was saved', async () => {
    const { accounts, sent } = await loggedIn(() => json(200, [{ ...ROW, display_name: 'Saved' }]));
    await expect(accounts.updateDisplayName(USER.id, 'Typed')).resolves.toEqual({
      userId: 'user-1',
      displayName: 'Saved',
    });
    expect(sent).toEqual(['PATCH /rest/v1/profiles?id=eq.user-1&select=id%2Cdisplay_name']);
  });

  it('says "logged-out" without asking when nobody is logged in', async () => {
    const { accounts, sent } = accountsAnswering(() => json(200, []));
    await expect(accounts.getOwnProfile(USER.id)).rejects.toMatchObject({ code: 'logged-out' });
    await expect(accounts.updateDisplayName(USER.id, 'Dana')).rejects.toMatchObject({
      code: 'logged-out',
    });
    expect(sent).toEqual([]);
  });

  it('never touches the account that another tab switched to', async () => {
    const { accounts, sent } = await loggedIn(() => json(200, [ROW]));
    const previous = 'user-0';
    await expect(accounts.getOwnProfile(previous)).rejects.toMatchObject({ code: 'logged-out' });
    await expect(accounts.updateDisplayName(previous, 'Dana')).rejects.toMatchObject({
      code: 'logged-out',
    });
    expect(sent).toEqual([]);
  });

  it('does not take "zero rows changed" as saved', async () => {
    const { accounts } = await loggedIn(() => json(200, []));
    await expect(accounts.updateDisplayName(USER.id, 'Dana')).rejects.toMatchObject({
      code: 'unexpected',
    });
  });

  it('says "unexpected" when there is no profile to read', async () => {
    const { accounts } = await loggedIn(() => json(200, []));
    await expect(accounts.getOwnProfile(USER.id)).rejects.toMatchObject({ code: 'unexpected' });
  });

  it.each([
    [
      400,
      '23514',
      'new row for relation "profiles" violates check constraint "profiles_display_name_valid"',
      'invalid-display-name',
    ],
    [400, '23514', 'violates check constraint "something_else"', 'unexpected'],
    [401, 'PGRST301', 'JWT expired', 'logged-out'],
    [403, '42501', 'permission denied for table profiles', 'unexpected'],
    [500, 'XX000', 'broken', 'unavailable'],
  ])('a refused change: %i %s is "%s"', async (status, code, message, expected) => {
    const { accounts } = await loggedIn(() => json(status, { code, message }));
    await expect(accounts.updateDisplayName(USER.id, 'Dana')).rejects.toMatchObject({
      name: 'BackendError',
      code: expected,
    });
  });

  it('says "unavailable" when a change gets no answer', async () => {
    const { accounts } = await loggedIn(offline);
    await expect(accounts.updateDisplayName(USER.id, 'Dana')).rejects.toMatchObject({
      code: 'unavailable',
    });
  });
});

describe('onSessionChange', () => {
  const session: Session = { userId: 'user-1', email: 'dana@example.com' };

  it('tells once that nobody is logged in, then every change of person', async () => {
    const { accounts } = accountsAnswering((url) =>
      url.pathname.endsWith('/logout') ? json(204, undefined) : json(200, tokens()),
    );
    const listener = jest.fn();
    accounts.onSessionChange(listener);
    await settle();
    expect(listener.mock.calls).toEqual([[null]]);

    await accounts.logIn(CREDENTIALS);
    await accounts.logOut();
    expect(listener.mock.calls).toEqual([[null], [session], [null]]);
  });

  it('tells the current session once to a late listener', async () => {
    const { accounts } = await loggedIn(offline);
    const listener = jest.fn();
    accounts.onSessionChange(listener);
    await settle();
    expect(listener.mock.calls).toEqual([[session]]);
  });

  it('stays quiet when only the token was refreshed', async () => {
    const { accounts, client } = await loggedIn(() => json(200, tokens(3600, 'refresh-2')));
    const listener = jest.fn();
    accounts.onSessionChange(listener);
    await settle();

    const { data } = await client.auth.refreshSession();
    expect(data.session?.refresh_token).toBe('refresh-2');
    expect(listener.mock.calls).toEqual([[session]]);
  });

  it('never calls after unsubscribing, also when the first call is still on its way', async () => {
    const { accounts } = accountsAnswering(() => json(200, tokens()));
    const early = jest.fn();
    accounts.onSessionChange(early)();
    const later = jest.fn();
    const stop = accounts.onSessionChange(later);
    await settle();
    stop();
    await accounts.logIn(CREDENTIALS);
    expect(early).not.toHaveBeenCalled();
    expect(later.mock.calls).toEqual([[null]]);
  });
});

describe('logOut', () => {
  async function expectLoggedOut(made: Awaited<ReturnType<typeof loggedIn>>) {
    const listener = jest.fn();
    made.accounts.onSessionChange(listener);
    await settle();
    expect(listener.mock.calls).toEqual([[null]]);
    await expect(made.accounts.getOwnProfile(USER.id)).rejects.toMatchObject({
      code: 'logged-out',
    });
  }

  it('logs out this device only', async () => {
    const made = await loggedIn(() => json(204, undefined));
    await made.accounts.logOut();
    expect(made.sent).toEqual(['POST /auth/v1/logout?scope=local']);
    await expectLoggedOut(made);
  });

  it.each<[string, Answer]>([
    ['cannot be reached', offline],
    ['answers 503', () => json(503, { message: 'down' })],
    ['answers 500', () => json(500, { code: 'unexpected_failure', message: 'broken' })],
    ['answers 429', () => json(429, { code: 'over_request_rate_limit', message: 'slow down' })],
    ['answers with a web page', () => new Response('<html>', { status: 404 })],
  ])('logs out when the backend %s', async (_, answer) => {
    const made = await loggedIn(answer);
    await expect(made.accounts.logOut()).resolves.toBeUndefined();
    await expectLoggedOut(made);
  });

  it('logs out when the login expired and the backend cannot be reached', async () => {
    jest.useFakeTimers();
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    const made = await loggedIn(offline, -10);

    const result = made.accounts.logOut();
    await jest.advanceTimersByTimeAsync(120_000);
    await expect(result).resolves.toBeUndefined();

    jest.useRealTimers();
    await expectLoggedOut(made);
  });

  it('logs out when a refresh was refused just before the login expired', async () => {
    jest.useFakeTimers();
    // Expires soon: still usable, but already due for a refresh, which the backend refuses.
    const made = await loggedIn(
      () => json(400, { code: 'refresh_token_not_found', message: 'gone' }),
      30,
    );
    await made.client.auth.getSession();
    await jest.advanceTimersByTimeAsync(31_000);

    const result = made.accounts.logOut();
    await jest.advanceTimersByTimeAsync(1_000);
    await expect(result).resolves.toBeUndefined();

    jest.useRealTimers();
    await expectLoggedOut(made);
  });
});

// auth-js tells other tabs only in a browser, so this gives it just enough of one.
describe('two tabs of the same browser', () => {
  const stored = new Map<string, string>();
  const browser = globalThis as unknown as Record<string, unknown>;
  const window_ = browser.window as Record<string, unknown>;
  const saved = { ...window_ };
  const clients: ReturnType<typeof accountsAnswering>['client'][] = [];

  beforeAll(() => {
    browser.document = { visibilityState: 'visible' };
    browser.localStorage = {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => void stored.set(key, value),
      removeItem: (key: string) => void stored.delete(key),
    };
    Object.assign(window_, {
      location: { href: 'http://localhost:8081/' },
      addEventListener: () => {},
      removeEventListener: () => {},
    });
  });

  afterAll(async () => {
    for (const client of clients) await client.auth.dispose();
    delete browser.document;
    delete browser.localStorage;
    Object.assign(window_, saved);
  });

  function openTab() {
    // Real tabs don't share memory; these two do, and auth-js warns about that.
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    const tab = accountsAnswering((url) =>
      url.pathname.endsWith('/logout') ? json(204, undefined) : json(200, tokens()),
    );
    clients.push(tab.client);
    const listener = jest.fn();
    tab.accounts.onSessionChange(listener);
    return { ...tab, listener };
  }

  it('hears about logging in and out in the other one', async () => {
    const first = openTab();
    const second = openTab();
    await settle();

    await first.accounts.logIn(CREDENTIALS);
    await settle();
    await first.accounts.logOut();
    await settle();

    expect(second.listener.mock.calls).toEqual([
      [null],
      [{ userId: 'user-1', email: 'dana@example.com' }],
      [null],
    ]);
  });
});
