import { BackendError, type AccountPort, type Profile, type Session } from '../ports';
import { TIMEOUT_MS, type AppSupabaseClient } from './client';
import { toAuthBackendError, toBackendError } from './errors';

const PROFILE_COLUMNS = 'id, display_name';

export function createSupabaseAccounts(client: AppSupabaseClient): AccountPort {
  /** Stops if this device is logged out, or logged in as someone else by now. */
  async function requireLogin(userId: string): Promise<void> {
    const { data, error } = await client.auth.getSession();
    if (error) throw toAuthBackendError(error);
    if (data.session?.user.id !== userId) throw new BackendError('logged-out');
  }

  return {
    signUp: ({ email, password, displayName }) =>
      appErrorsOnly(async () => {
        const { data, error } = await client.auth.signUp({
          email,
          password,
          options: { data: { display_name: displayName } },
        });
        if (error) throw error;
        // No session means email confirmation is on, which this app doesn't support.
        if (!data.session) throw new BackendError('unexpected');
      }),

    logIn: ({ email, password }) =>
      appErrorsOnly(async () => {
        const { error } = await client.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }),

    logOut: () =>
      appErrorsOnly(async () => {
        // "local" ends this device's login and no other. auth-js forgets the login before it
        // tells the backend, so an error here only means the backend wasn't told.
        await client.auth.signOut({ scope: 'local' });

        // Check instead of trusting. One case keeps the login: a refresh was refused while the
        // login still worked, and it expired less than a minute later. auth-js then answers from
        // its memory of that refusal and leaves the login stored.
        let left = await client.auth.getSession();
        if (left.error) {
          await removeStoredSession(client);
          left = await client.auth.getSession();
        }
        if (left.error || left.data.session) throw new BackendError('unexpected');
      }),

    onSessionChange(listener) {
      let told: Session | null | undefined;
      let stopped = false;

      const { data } = client.auth.onAuthStateChange((_event, current) => {
        // This must stay synchronous: awaiting the client in here can deadlock it.
        const session = current
          ? { userId: current.user.id, email: current.user.email ?? '' }
          : null;
        // A refreshed token is not a change of person.
        const same =
          told !== undefined && told?.userId === session?.userId && told?.email === session?.email;
        if (stopped || same) return;
        told = session;
        listener(session);
      });

      return () => {
        stopped = true;
        data.subscription.unsubscribe();
      };
    },

    getOwnProfile: (userId) =>
      appErrorsOnly(async () => {
        await requireLogin(userId);
        const { data, error, status } = await client
          .from('profiles')
          .select(PROFILE_COLUMNS)
          .eq('id', userId)
          .abortSignal(AbortSignal.timeout(TIMEOUT_MS));
        if (error) throw toBackendError(status, error);
        return ownProfile(data);
      }),

    updateDisplayName: (userId, displayName) =>
      appErrorsOnly(async () => {
        await requireLogin(userId);
        const { data, error, status } = await client
          .from('profiles')
          .update({ display_name: displayName })
          .eq('id', userId)
          .select(PROFILE_COLUMNS)
          .abortSignal(AbortSignal.timeout(TIMEOUT_MS));
        if (error) throw toBackendError(status, error);
        return ownProfile(data);
      }),
  };
}

/**
 * A workaround: auth-js has no public way to forget a login without asking the backend.
 * It uses a private method, so check it when upgrading supabase-js. The logOut tests cover it.
 */
function removeStoredSession(client: AppSupabaseClient): Promise<void> {
  const auth = client.auth as unknown as { _removeSession(): Promise<void> };
  return auth._removeSession();
}

/** The one row that was asked for. The database can answer "no rows" without any error. */
function ownProfile(rows: { id: string; display_name: string }[]): Profile {
  const [row] = rows;
  if (!row) throw new BackendError('unexpected');
  return { userId: row.id, displayName: row.display_name };
}

/** Runs one action, and makes sure only the app's own errors come out of it. */
async function appErrorsOnly<T>(action: () => Promise<T>): Promise<T> {
  try {
    return await action();
  } catch (error) {
    throw toAuthBackendError(error);
  }
}
