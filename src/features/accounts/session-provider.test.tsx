import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import type { AccountPort, Session } from '@/api';

import { SessionProvider, useSession } from './session-provider';
import { createFakeAccounts, DANA, sessionOf } from './testing/fake-accounts';

function ShowSession() {
  const { state } = useSession();
  return <Text>{state.status === 'logged-in' ? state.session.email : state.status}</Text>;
}

describe('SessionProvider', () => {
  it('ignores a backend that it stopped listening to', async () => {
    let lateCallback: (session: Session | null) => void = () => {};
    const oldPort: AccountPort = {
      ...createFakeAccounts().port,
      onSessionChange(listener) {
        lateCallback = listener;
        return () => {}; // A backend that keeps calling after it was told to stop.
      },
    };
    const newPort = createFakeAccounts({ loggedIn: DANA }).port;
    const getOld = () => oldPort;
    const getNew = () => newPort;

    const view = (getAccounts: () => AccountPort) => (
      <SessionProvider getAccounts={getAccounts}>
        <ShowSession />
      </SessionProvider>
    );
    await render(view(getOld));
    expect(screen.getByText('loading')).toBeOnTheScreen();
    await screen.rerender(view(getNew));
    expect(screen.getByText(DANA.email)).toBeOnTheScreen();

    await act(() => lateCallback({ ...sessionOf(DANA), email: 'old@example.com' }));
    expect(screen.getByText(DANA.email)).toBeOnTheScreen();
  });
});
