import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react';

import type { AccountPort, BackendErrorCode, Session } from '@/api';

import { toProblemCode } from './problems';

export type SessionState =
  | { status: 'loading' }
  | { status: 'logged-out' }
  | { status: 'logged-in'; session: Session }
  /** The backend couldn't even be created. */
  | { status: 'failed'; code: BackendErrorCode };

interface SessionContextValue {
  state: SessionState;
  getAccounts: () => AccountPort;
}

const SessionContext = createContext<SessionContextValue | null>(null);

interface SessionProviderProps {
  /**
   * Passed in, so tests can use a fake. A function, so an error while creating the backend can
   * be shown on screen. It must always return the same backend.
   */
  getAccounts: () => AccountPort;
  children: ReactNode;
}

/** Follows who is logged in, and shares it with every page. */
export function SessionProvider({ getAccounts, children }: SessionProviderProps) {
  const backend = useMemo(() => tryBackend(getAccounts), [getAccounts]);
  const [answer, setAnswer] = useState<SessionState>({ status: 'loading' });
  const state = backend.isWorking ? answer : backend.failure;

  useEffect(() => {
    if (!backend.isWorking) return;
    let isCurrent = true;
    const stopListening = backend.accounts.onSessionChange((session) => {
      // A backend that we stopped listening to can't change anything any more.
      if (!isCurrent) return;
      setAnswer(session ? { status: 'logged-in', session } : { status: 'logged-out' });
    });
    return () => {
      isCurrent = false;
      stopListening();
    };
  }, [backend]);

  return <SessionContext value={{ state, getAccounts }}>{children}</SessionContext>;
}

/** Creating the backend fails when this computer has no settings yet. */
function tryBackend(getAccounts: () => AccountPort) {
  try {
    return { isWorking: true, accounts: getAccounts() } as const;
  } catch (error) {
    const failure: SessionState = { status: 'failed', code: toProblemCode(error) };
    return { isWorking: false, failure } as const;
  }
}

export function useSession(): SessionContextValue {
  const value = use(SessionContext);
  if (!value) throw new Error('useSession needs a SessionProvider above it');
  return value;
}
