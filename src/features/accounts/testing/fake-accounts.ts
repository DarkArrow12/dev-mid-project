import { BackendError, type AccountPort, type BackendErrorCode, type Session } from '@/api';

interface Person {
  userId: string;
  email: string;
  password: string;
  displayName: string;
}

export const DANA: Person = {
  userId: 'dana-id',
  email: 'dana@example.com',
  password: 'powder-snow',
  displayName: 'Dana',
};

type Action = Exclude<keyof AccountPort, 'onSessionChange'>;

interface FakeOptions {
  /** Accounts that already exist. */
  people?: Person[];
  /** Who is logged in when the app opens. */
  loggedIn?: Person;
  /** True: the first session answer never comes by itself. Send it with changeSession. */
  isSessionPending?: boolean;
}

/** An account backend in memory, with switches to make it slow or make it fail. */
export function createFakeAccounts({ people = [], loggedIn, isSessionPending }: FakeOptions = {}) {
  const accounts = [...people, ...(loggedIn ? [loggedIn] : [])].map((person) => ({ ...person }));
  const listeners = new Set<(session: Session | null) => void>();
  const failures = new Map<Action, BackendErrorCode>();
  const waits = new Map<Action, Promise<void>>();
  const calls: Action[] = [];
  let session = loggedIn ? sessionOf(loggedIn) : null;

  function changeSession(next: Session | null) {
    session = next;
    listeners.forEach((listener) => listener(next));
  }

  /** Every action starts here, so the switches work the same way for all of them. */
  async function begin(action: Action) {
    calls.push(action);
    const wait = waits.get(action);
    waits.delete(action);
    await wait;
    const code = failures.get(action);
    failures.delete(action);
    if (code) throw new BackendError(code);
  }

  /** Refuses when someone else is logged in by now, like the real backend. */
  function ownAccount(userId: string) {
    const account = accounts.find((one) => one.userId === userId);
    if (!account || session?.userId !== userId) throw new BackendError('logged-out');
    return account;
  }

  const port: AccountPort = {
    async signUp(input) {
      await begin('signUp');
      if (accounts.some(({ email }) => email === input.email)) {
        throw new BackendError('email-taken');
      }
      const person = { userId: `person-${accounts.length + 1}`, ...input };
      accounts.push(person);
      changeSession(sessionOf(person));
    },
    async logIn({ email, password }) {
      await begin('logIn');
      const person = accounts.find((one) => one.email === email && one.password === password);
      if (!person) throw new BackendError('wrong-login');
      changeSession(sessionOf(person));
    },
    async logOut() {
      await begin('logOut');
      changeSession(null);
    },
    onSessionChange(listener) {
      listeners.add(listener);
      if (!isSessionPending) listener(session);
      return () => listeners.delete(listener);
    },
    async getOwnProfile(userId) {
      const { displayName } = ownAccount(userId);
      await begin('getOwnProfile');
      return { userId, displayName };
    },
    async updateDisplayName(userId, displayName) {
      const account = ownAccount(userId);
      await begin('updateDisplayName');
      account.displayName = displayName;
      return { userId, displayName };
    },
  };

  return {
    port,
    changeSession,
    /** Another tab logs in as someone else, and this tab hasn't heard about it yet. */
    changeSessionUnheard: (next: Session) => void (session = next),
    nameOf: (person: Person) =>
      accounts.find(({ userId }) => userId === person.userId)?.displayName,
    /** The next call to this action fails with this code. */
    failNext: (action: Action, code: BackendErrorCode) => void failures.set(action, code),
    /** The next call to this action waits until the returned function is called. */
    holdNext(action: Action) {
      let release = () => {};
      waits.set(action, new Promise((resolve) => (release = resolve)));
      return () => release();
    },
    timesCalled: (action: Action) => calls.filter((call) => call === action).length,
  };
}

export function sessionOf({ userId, email }: Person): Session {
  return { userId, email };
}
