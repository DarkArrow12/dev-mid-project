import { fireEvent, render, screen } from '@testing-library/react-native';

import { BackendError, type ClockPort } from '@/api';

import { ServerStatus } from './server-status';

describe('ServerStatus', () => {
  it('shows that the server answered', async () => {
    const clock: ClockPort = { getServerTime: async () => Date.now() };
    await render(<ServerStatus getClock={() => clock} />);
    expect(await screen.findByText('Connected to the server')).toBeTruthy();
  });

  it('explains a failure and recovers when the person tries again', async () => {
    let online = false;
    const clock: ClockPort = {
      getServerTime: async () => {
        if (!online) throw new BackendError('unavailable');
        return Date.now();
      },
    };
    await render(<ServerStatus getClock={() => clock} />);
    expect(await screen.findByText(/can't reach the server/i)).toBeTruthy();

    online = true;
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Connected to the server')).toBeTruthy();
  });
});
