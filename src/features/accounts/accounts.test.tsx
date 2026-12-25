import { act, screen, userEvent } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { BackendError, type AccountPort } from '@/api';

import { createFakeAccounts, DANA, sessionOf } from './testing/fake-accounts';

// These tests open the real routes in src/app. Only the backend is replaced.
let mockGetAccounts: () => AccountPort;
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getBackend: () => ({ accounts: mockGetAccounts() }),
}));

// Jest can't read CSS. The browser check covers it.
jest.mock('@/theme/global.css', () => ({}));

const NOA = { ...DANA, userId: 'noa-id', email: 'noa@example.com', displayName: 'Noa' };

type FakeAccounts = ReturnType<typeof createFakeAccounts>;

async function openApp(accounts: FakeAccounts, initialUrl = '/') {
  mockGetAccounts = () => accounts.port;
  await renderRouter('./src/app', { initialUrl });
  return userEvent.setup();
}

const field = (label: string) => screen.getByLabelText(label);
const button = (name: string) => screen.getByRole('button', { name });
const heading = (name: string) => screen.findByRole('heading', { name });

async function fillSignUp(
  user: ReturnType<typeof userEvent.setup>,
  { displayName = 'Dana', email = DANA.email, password = DANA.password } = {},
) {
  if (displayName) await user.type(field('Display name'), displayName);
  if (email) await user.type(field('Email'), email);
  if (password) await user.type(field('Password'), password);
}

describe('opening the app', () => {
  it('shows neither the log-in form nor the home page while the session is loading', async () => {
    const accounts = createFakeAccounts({ people: [DANA], isSessionPending: true });
    await openApp(accounts);
    expect(screen.getByLabelText('Opening the app')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Log in' })).toBeNull();
    expect(screen.queryByText('No trips yet')).toBeNull();

    await act(() => accounts.changeSession(sessionOf(DANA)));
    expect(await heading('Hi, Dana')).toBeOnTheScreen();
  });

  it('says what to do when opening takes too long', async () => {
    jest.useFakeTimers();
    try {
      await openApp(createFakeAccounts({ isSessionPending: true }));
      expect(screen.queryByText(/taking longer than usual/)).toBeNull();
      await act(() => jest.advanceTimersByTime(10_000));
      expect(screen.getByText(/taking longer than usual/)).toBeOnTheScreen();
    } finally {
      jest.useRealTimers();
    }
  });

  it.each([
    ['logged out', undefined, '/log-in'],
    ['logged in', DANA, '/'],
  ])('leads from an unknown address back to the app when %s', async (_, loggedIn, path) => {
    const user = await openApp(createFakeAccounts({ loggedIn }), '/nowhere');
    expect(await heading("This page doesn't exist")).toBeOnTheScreen();
    await user.press(screen.getByRole('link', { name: /^Go to/ }));
    expect(screen).toHavePathname(path);
  });

  it.each(['/', '/profile'])('sends a logged-out person from %s to log-in', async (url) => {
    await openApp(createFakeAccounts(), url);
    expect(button('Log in')).toBeOnTheScreen();
    expect(screen.queryByText('No trips yet')).toBeNull();
    expect(screen).toHavePathname('/log-in');
  });

  it.each(['/log-in', '/sign-up'])('sends a logged-in person from %s to home', async (url) => {
    await openApp(createFakeAccounts({ loggedIn: DANA }), url);
    expect(await heading('Hi, Dana')).toBeOnTheScreen();
    expect(screen).toHavePathname('/');
  });

  it('explains what to do when this computer is not set up', async () => {
    mockGetAccounts = () => {
      throw new BackendError('misconfigured');
    };
    await renderRouter('./src/app');
    expect(screen.getByText(/npm run setup/)).toBeOnTheScreen();
  });
});

describe('sign-up', () => {
  it('creates the account and opens home with the chosen name', async () => {
    const user = await openApp(createFakeAccounts(), '/sign-up');
    await fillSignUp(user, { displayName: '  דנה  ' });
    await user.press(button('Create account'));
    expect(await heading('Hi, דנה')).toBeOnTheScreen();
  });

  it('ties each problem to its field, sends nothing and keeps what was typed', async () => {
    const accounts = createFakeAccounts();
    const user = await openApp(accounts, '/sign-up');
    await fillSignUp(user, { displayName: '', password: 'short' });
    await user.press(button('Create account'));

    expect(field('Display name')).toHaveProp('accessibilityHint', 'Enter a name.');
    expect(field('Password')).toHaveProp('accessibilityHint', 'Use 8 or more characters.');
    expect(field('Email')).toHaveProp('aria-invalid', false);
    expect(field('Email')).toHaveDisplayValue(DANA.email);
    expect(field('Password')).toHaveDisplayValue('short');
    expect(accounts.timesCalled('signUp')).toBe(0);
  });

  it('removes a problem as soon as the person changes that field', async () => {
    const user = await openApp(createFakeAccounts(), '/sign-up');
    await user.press(button('Create account'));
    expect(screen.getByText('Enter a name.')).toBeOnTheScreen();
    await user.type(field('Display name'), 'D');
    expect(screen.queryByText('Enter a name.')).toBeNull();
    expect(screen.getByText('Enter your email.')).toBeOnTheScreen();
  });

  it('shows a refused email next to the email field', async () => {
    const user = await openApp(createFakeAccounts({ people: [DANA] }), '/sign-up');
    await fillSignUp(user);
    await user.press(button('Create account'));
    expect(field('Email')).toHaveProp('accessibilityHint', expect.stringMatching(/log in/i));
    expect(field('Email')).toHaveDisplayValue(DANA.email);
  });
});

describe('log-in', () => {
  it('opens home when the person presses Enter in the password field', async () => {
    const user = await openApp(createFakeAccounts({ people: [DANA] }));
    await user.type(field('Email'), DANA.email);
    await user.type(field('Password'), DANA.password, { submitEditing: true });
    expect(await heading('Hi, Dana')).toBeOnTheScreen();
  });

  it('does not say which of the two was wrong, and keeps both', async () => {
    const user = await openApp(createFakeAccounts({ people: [DANA] }));
    await user.type(field('Email'), DANA.email);
    await user.type(field('Password'), 'wrong-password');
    await user.press(button('Log in'));

    expect(screen.getByRole('alert')).toHaveTextContent(/email and password don't match/i);
    expect(field('Email')).toHaveProp('aria-invalid', false);
    expect(field('Password')).toHaveProp('aria-invalid', false);
    expect(field('Email')).toHaveDisplayValue(DANA.email);
    expect(field('Password')).toHaveDisplayValue('wrong-password');
  });

  it('sends once when the person presses twice, and shows that it is working', async () => {
    const accounts = createFakeAccounts({ people: [DANA] });
    const release = accounts.holdNext('logIn');
    const user = await openApp(accounts);
    await user.type(field('Email'), DANA.email);
    await user.type(field('Password'), DANA.password, { submitEditing: true });
    await user.press(button('Logging in…'));
    expect(button('Logging in…')).toBeBusy();
    expect(accounts.timesCalled('logIn')).toBe(1);

    await act(release);
    expect(await heading('Hi, Dana')).toBeOnTheScreen();
  });

  it('shows and hides the password', async () => {
    const user = await openApp(createFakeAccounts());
    expect(field('Password')).toHaveProp('secureTextEntry', true);
    await user.press(button('Show password'));
    expect(field('Password')).toHaveProp('secureTextEntry', false);
    await user.press(button('Hide password'));
    expect(field('Password')).toHaveProp('secureTextEntry', true);
  });

  it('leads to sign-up and back', async () => {
    const user = await openApp(createFakeAccounts());
    await user.press(screen.getByRole('link', { name: 'Create an account' }));
    expect(screen).toHavePathname('/sign-up');
    await user.press(screen.getByRole('link', { name: 'Log in' }));
    expect(screen).toHavePathname('/log-in');
  });
});

describe('home', () => {
  it('explains that the name could not be loaded, and recovers', async () => {
    const accounts = createFakeAccounts({ loggedIn: DANA });
    accounts.failNext('getOwnProfile', 'unavailable');
    const user = await openApp(accounts);
    expect(await screen.findByRole('alert')).toHaveTextContent(/can't reach the server/i);
    await user.press(button('Try again'));
    expect(await heading('Hi, Dana')).toBeOnTheScreen();
  });

  it('reads the name again after logging out and in, because it may have changed', async () => {
    const accounts = createFakeAccounts({ loggedIn: DANA });
    await openApp(accounts);
    expect(await heading('Hi, Dana')).toBeOnTheScreen();
    await act(() => accounts.changeSession(null));

    const answer = accounts.holdNext('getOwnProfile');
    await act(() => accounts.changeSession(sessionOf(DANA)));
    expect(screen.queryByRole('heading', { name: 'Hi, Dana' })).toBeNull();
    await act(answer);
    expect(await heading('Hi, Dana')).toBeOnTheScreen();
  });

  it('never shows the previous person after someone else logs in', async () => {
    const accounts = createFakeAccounts({ people: [NOA], loggedIn: DANA });
    const releaseDana = accounts.holdNext('getOwnProfile');
    await openApp(accounts);
    await act(() => accounts.changeSession(sessionOf(NOA)));
    expect(await heading('Hi, Noa')).toBeOnTheScreen();

    await act(releaseDana);
    expect(await heading('Hi, Noa')).toBeOnTheScreen();
  });
});

describe('while a form is being sent', () => {
  it('cannot be edited, so an answer always belongs to what is on the page', async () => {
    const accounts = createFakeAccounts({ people: [DANA] });
    const answer = accounts.holdNext('signUp');
    const user = await openApp(accounts, '/sign-up');
    await fillSignUp(user);
    await user.press(button('Create account'));
    expect(field('Email')).toHaveProp('editable', false);

    await act(answer);
    expect(field('Email')).toHaveProp('editable', true);
    expect(field('Email')).toHaveDisplayValue(DANA.email);
    expect(screen.getByText(/already has an account/)).toBeOnTheScreen();
  });
});

describe('profile', () => {
  it('saves a new name, says so, and home shows it', async () => {
    const user = await openApp(createFakeAccounts({ loggedIn: DANA }));
    await user.press(await screen.findByRole('link', { name: 'Profile' }));
    expect(screen.getByText(DANA.email)).toBeOnTheScreen();

    await user.clear(field('Display name'));
    await user.type(field('Display name'), 'Dana K');
    await user.press(button('Save name'));
    expect(screen.getByText('Name saved.')).toBeOnTheScreen();

    await user.press(screen.getByRole('link', { name: 'Back to home' }));
    expect(await heading('Hi, Dana K')).toBeOnTheScreen();
  });

  it('keeps the typed name when saving fails, so the person can try again', async () => {
    const accounts = createFakeAccounts({ loggedIn: DANA });
    accounts.failNext('updateDisplayName', 'unavailable');
    const user = await openApp(accounts, '/profile');
    await user.type(await screen.findByLabelText('Display name'), ' K');
    await user.press(button('Save name'));
    expect(screen.getByRole('alert')).toHaveTextContent(/can't reach the server/i);
    expect(field('Display name')).toHaveDisplayValue('Dana K');

    await user.press(button('Save name'));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('Name saved.')).toBeOnTheScreen();
  });

  it('waits for a slow save when the person leaves the page and comes back', async () => {
    const accounts = createFakeAccounts({ loggedIn: DANA });
    const finishSaving = accounts.holdNext('updateDisplayName');
    const user = await openApp(accounts, '/profile');
    await user.type(await screen.findByLabelText('Display name'), ' K');
    await user.press(button('Save name'));
    await user.press(screen.getByRole('link', { name: 'Back to home' }));
    await user.press(await screen.findByRole('link', { name: 'Profile' }));

    // The name on its way is shown, and a second save can't overtake it.
    expect(field('Display name')).toHaveDisplayValue('Dana K');
    expect(field('Display name')).toHaveProp('editable', false);
    await user.press(button('Saving…'));
    expect(accounts.timesCalled('updateDisplayName')).toBe(1);

    await act(finishSaving);
    expect(await heading('Dana K')).toBeOnTheScreen();
    expect(field('Display name')).toHaveDisplayValue('Dana K');
    expect(button('Save name')).toBeOnTheScreen();
  });

  it('still shows why a save failed after leaving the page and coming back', async () => {
    const accounts = createFakeAccounts({ loggedIn: DANA });
    const answer = accounts.holdNext('updateDisplayName');
    accounts.failNext('updateDisplayName', 'unavailable');
    const user = await openApp(accounts, '/profile');
    await user.type(await screen.findByLabelText('Display name'), ' K');
    await user.press(button('Save name'));
    await user.press(screen.getByRole('link', { name: 'Back to home' }));
    await act(answer);
    await user.press(await screen.findByRole('link', { name: 'Profile' }));

    expect(screen.getByRole('alert')).toHaveTextContent(/can't reach the server/i);
    expect(field('Display name')).toHaveDisplayValue('Dana K');
  });

  it('sends nothing when the name is the same', async () => {
    const accounts = createFakeAccounts({ loggedIn: DANA });
    const user = await openApp(accounts, '/profile');
    await user.type(await screen.findByLabelText('Display name'), ' ', { submitEditing: true });
    await user.press(button('Save name'));
    expect(accounts.timesCalled('updateDisplayName')).toBe(0);
  });

  it('saves nothing when someone else logged in from another tab', async () => {
    const accounts = createFakeAccounts({ people: [NOA], loggedIn: DANA });
    const user = await openApp(accounts, '/profile');
    await user.type(await screen.findByLabelText('Display name'), ' K');
    accounts.changeSessionUnheard(sessionOf(NOA));
    await user.press(button('Save name'));

    expect(screen.getByRole('alert')).toHaveTextContent(/your login has ended/i);
    expect(accounts.nameOf(DANA)).toBe('Dana');
    expect(accounts.nameOf(NOA)).toBe('Noa');
  });

  it('still offers log out when the profile cannot be read', async () => {
    const accounts = createFakeAccounts({ loggedIn: DANA });
    accounts.failNext('getOwnProfile', 'unavailable');
    const user = await openApp(accounts, '/profile');
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeOnTheScreen();
    await user.press(button('Log out'));
    expect(screen).toHavePathname('/log-in');
  });

  it('logs out and closes the pages for logged-in people', async () => {
    const user = await openApp(createFakeAccounts({ loggedIn: DANA }), '/profile');
    await user.press(button('Log out'));
    expect(screen).toHavePathname('/log-in');
    expect(screen.queryByText(DANA.email)).toBeNull();
  });
});
