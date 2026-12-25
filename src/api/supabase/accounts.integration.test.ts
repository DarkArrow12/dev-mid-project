import { createClient } from '@supabase/supabase-js';

import type { Session } from '../ports';
import { createSupabaseAccounts } from './accounts';
import { createAppClient } from './client';

// Runs against the real local Supabase: "npm run test:integration".
// Each run creates three accounts; example.com addresses never receive mail.

const run = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
const PASSWORD = 'correct-horse-1';
const email = (who: string) => `${who}-${run}@example.com`;

/** The app's own adapter, with its own login, like one more device. */
function openApp() {
  const client = createAppClient();
  return { client, accounts: createSupabaseAccounts(client) };
}

/** Plain supabase-js, like someone calling our backend without our app. */
function openRawClient() {
  return createClient(
    process.env.EXPO_PUBLIC_SUPABASE_URL!,
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}

async function signUpDirectly(who: string, data?: Record<string, unknown>) {
  const client = openRawClient();
  const signUp = await client.auth.signUp({
    email: email(who),
    password: PASSWORD,
    options: { data },
  });
  if (!signUp.data.user) throw signUp.error;
  return { client, userId: signUp.data.user.id };
}

async function currentSession(accounts: ReturnType<typeof openApp>['accounts']) {
  return new Promise<Session | null>((resolve) => {
    const stop = accounts.onSessionChange((session) => {
      resolve(session);
      queueMicrotask(() => stop());
    });
  });
}

const dana = openApp();
let danaId: string;
let unnamed: Awaited<ReturnType<typeof signUpDirectly>>;
let misnamed: Awaited<ReturnType<typeof signUpDirectly>>;

beforeAll(async () => {
  await dana.accounts.signUp({ email: email('dana'), password: PASSWORD, displayName: 'Dana' });
  danaId = (await currentSession(dana.accounts))!.userId;
  unnamed = await signUpDirectly('unnamed');
  misnamed = await signUpDirectly('misnamed', { display_name: 'x'.repeat(41) });
});

/** What Dana's own row says now. */
async function danasName() {
  return (await dana.accounts.getOwnProfile(danaId)).displayName;
}

describe('an account, on the real backend', () => {
  it('is logged in after signing up, and has the chosen name', async () => {
    await expect(currentSession(dana.accounts)).resolves.toEqual({
      userId: danaId,
      email: email('dana'),
    });
    await expect(dana.accounts.getOwnProfile(danaId)).resolves.toEqual({
      userId: danaId,
      displayName: 'Dana',
    });
  });

  it('really saves a new name, and logging out ends this device only', async () => {
    await expect(dana.accounts.updateDisplayName(danaId, 'Dana Levi')).resolves.toEqual({
      userId: danaId,
      displayName: 'Dana Levi',
    });

    const phone = openApp();
    await phone.accounts.logIn({ email: email('dana'), password: PASSWORD });
    await expect(phone.accounts.getOwnProfile(danaId)).resolves.toMatchObject({
      displayName: 'Dana Levi',
    });

    const { data } = await phone.client.auth.getSession();
    const phoneToken = data.session!.refresh_token;
    await phone.accounts.logOut();

    await expect(phone.accounts.getOwnProfile(danaId)).rejects.toMatchObject({
      code: 'logged-out',
    });
    // The phone's login is ended on the server too, and Dana's other device still works.
    const reuse = await openRawClient().auth.refreshSession({ refresh_token: phoneToken });
    expect(reuse.data.session).toBeNull();
    expect(reuse.error?.code).toBe('refresh_token_not_found');
    expect((await dana.client.auth.refreshSession()).data.session).not.toBeNull();
  });

  it('refuses a name the database does not allow', async () => {
    const before = await danasName();
    await expect(dana.accounts.updateDisplayName(danaId, ' padded ')).rejects.toMatchObject({
      code: 'invalid-display-name',
    });
    await expect(danasName()).resolves.toBe(before);
  });

  it('refuses a wrong password', async () => {
    await expect(
      openApp().accounts.logIn({ email: email('dana'), password: 'not-the-password' }),
    ).rejects.toMatchObject({ code: 'wrong-login' });
  });

  it.each([
    ['the same email again', email('dana'), PASSWORD, 'email-taken'],
    ['a short password', email('short'), 'short', 'weak-password'],
    ['a password over 72 characters', email('long'), 'a'.repeat(73), 'weak-password'],
    ['something that is not an email', 'not-an-email', PASSWORD, 'invalid-email'],
    ['a blank email', '', PASSWORD, 'invalid-email'],
  ])('refuses a sign-up with %s', async (_, address, password, code) => {
    await expect(
      openApp().accounts.signUp({ email: address, password, displayName: 'Dana' }),
    ).rejects.toMatchObject({ code });
  });

  it.each([
    ['no name', () => unnamed],
    ['an invalid name', () => misnamed],
  ])('calls a direct sign-up with %s "Skier"', async (_, who) => {
    const { client, userId } = who();
    const { data } = await client.from('profiles').select('id, display_name');
    expect(data).toEqual([{ id: userId, display_name: 'Skier' }]);
  });
});

describe("someone else and a person's profile", () => {
  it('cannot read or change it, but can do both with their own', async () => {
    const before = await danasName();
    const { client, userId } = unnamed;

    const read = await client.from('profiles').select('display_name').eq('id', danaId);
    expect(read).toMatchObject({ error: null, data: [] });
    const change = await client
      .from('profiles')
      .update({ display_name: 'Hacked' })
      .eq('id', danaId)
      .select('display_name');
    expect(change).toMatchObject({ error: null, data: [] });
    await expect(danasName()).resolves.toBe(before);

    const own = await client
      .from('profiles')
      .update({ display_name: 'Uri' })
      .eq('id', userId)
      .select('display_name');
    expect(own).toMatchObject({ error: null, data: [{ display_name: 'Uri' }] });
  });

  it('cannot get at it without signing in', async () => {
    const before = await danasName();
    const stranger = openRawClient();
    const refused = { status: 401, error: { code: '42501' } };

    await expect(stranger.from('profiles').select('display_name')).resolves.toMatchObject(refused);
    await expect(
      stranger.from('profiles').update({ display_name: 'Hacked' }).eq('id', danaId),
    ).resolves.toMatchObject(refused);
    await expect(
      stranger.from('profiles').insert({ id: danaId, display_name: 'Hacked' }),
    ).resolves.toMatchObject(refused);
    await expect(stranger.from('profiles').delete().eq('id', danaId)).resolves.toMatchObject(
      refused,
    );
    await expect(openApp().accounts.getOwnProfile(danaId)).rejects.toMatchObject({
      code: 'logged-out',
    });
    await expect(danasName()).resolves.toBe(before);
  });
});

describe('what even the owner cannot do directly', () => {
  it('cannot change the id, or add or delete a profile', async () => {
    // The pair, that the owner can read and rename this row, is proven above.
    const before = await danasName();
    const profiles = () => dana.client.from('profiles');
    const refused = { status: 403, error: { code: '42501' } };
    const otherId = '00000000-0000-4000-8000-000000000000';

    await expect(profiles().update({ id: otherId }).eq('id', danaId)).resolves.toMatchObject(
      refused,
    );
    await expect(profiles().insert({ id: danaId, display_name: 'Twice' })).resolves.toMatchObject(
      refused,
    );
    await expect(profiles().delete().eq('id', danaId)).resolves.toMatchObject(refused);
    await expect(danasName()).resolves.toBe(before);
  });

  it('cannot reach the private schema over HTTP', async () => {
    const client = openRawClient();
    await client.auth.signInWithPassword({ email: email('unnamed'), password: PASSWORD });

    const answer = await client.schema('private').rpc('is_valid_display_name', { name: 'Dana' });
    // PGRST106: the schema isn't one the API serves.
    expect(answer).toMatchObject({ status: 406, error: { code: 'PGRST106' } });
  });
});
