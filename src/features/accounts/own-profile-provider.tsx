import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { BackendError, type BackendErrorCode, type Profile } from '@/api';

import { toProblemCode } from './problems';
import { useSession } from './session-provider';

export type OwnProfileState =
  | { status: 'loading' }
  | { status: 'ready'; profile: Profile }
  | { status: 'failed'; code: BackendErrorCode };

/** A new name that isn't saved: still on its way, or refused when there is a code. */
export interface UnsavedName {
  displayName: string;
  code?: BackendErrorCode;
}

interface OwnProfile {
  state: OwnProfileState;
  /** Kept here and not on the page, so it's still known when someone leaves and comes back. */
  unsavedName: UnsavedName | undefined;
  retry: () => void;
  /** Throws a BackendError when it fails. */
  saveDisplayName: (displayName: string) => Promise<void>;
}

const OwnProfileContext = createContext<OwnProfile | null>(null);

/** Loads the profile of the logged-in person once, and shares it, so home sees a new name too. */
export function OwnProfileProvider({ children }: { children: ReactNode }) {
  const { state: session, getAccounts } = useSession();
  const userId = session.status === 'logged-in' ? session.session.userId : null;
  const [attempt, setAttempt] = useState(0);
  const [answer, setAnswer] = useState<{ userId: string; state: OwnProfileState }>();
  const [unsavedName, setUnsavedName] = useState<UnsavedName>();
  // An answer about someone else doesn't count.
  const state = answer?.userId === userId ? answer.state : ({ status: 'loading' } as const);

  useEffect(() => {
    if (userId === null) return;
    let isCurrent = true;

    async function load(ownId: string): Promise<OwnProfileState> {
      try {
        return { status: 'ready', profile: await getAccounts().getOwnProfile(ownId) };
      } catch (error) {
        return { status: 'failed', code: toProblemCode(error) };
      }
    }
    void load(userId).then((loaded) => {
      if (isCurrent) setAnswer({ userId, state: loaded });
    });

    return () => {
      isCurrent = false;
      // Forget it all on log-out and on a new try. The name may have changed on another device.
      setAnswer(undefined);
      setUnsavedName(undefined);
    };
  }, [userId, attempt, getAccounts]);

  async function saveDisplayName(displayName: string) {
    if (userId === null) throw new BackendError('logged-out');
    // The person this page shows. Another tab may have logged in as someone else by now, and then
    // the backend refuses instead of giving them this name.
    const sent: UnsavedName = { displayName };
    setUnsavedName(sent);
    try {
      const profile = await getAccounts().updateDisplayName(userId, displayName);
      // Someone else may have logged in while this was on its way. Then it's not their profile.
      setAnswer((current) =>
        current?.userId === userId ? { userId, state: { status: 'ready', profile } } : current,
      );
      setUnsavedName((current) => (current === sent ? undefined : current));
    } catch (error) {
      const refused = { displayName, code: toProblemCode(error) };
      setUnsavedName((current) => (current === sent ? refused : current));
      throw error;
    }
  }

  const retry = () => setAttempt((previous) => previous + 1);

  return (
    <OwnProfileContext value={{ state, unsavedName, retry, saveDisplayName }}>
      {children}
    </OwnProfileContext>
  );
}

export function useOwnProfile(): OwnProfile {
  const value = use(OwnProfileContext);
  if (!value) throw new Error('useOwnProfile needs an OwnProfileProvider above it');
  return value;
}
