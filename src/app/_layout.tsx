import { Stack } from 'expo-router';

import { getBackend } from '@/api';
import { OwnProfileProvider } from '@/features/accounts/own-profile-provider';
import { SessionProvider, useSession } from '@/features/accounts/session-provider';
import { LoadingScreen, StartupProblemScreen } from '@/features/accounts/startup-screens';
import '@/theme/global.css';
import { useAppFonts } from '@/theme/use-app-fonts';

const getAccounts = () => getBackend().accounts;

export default function RootLayout() {
  const areFontsReady = useAppFonts();
  if (!areFontsReady) return <LoadingScreen />;

  return (
    <SessionProvider getAccounts={getAccounts}>
      <OwnProfileProvider>
        <Pages />
      </OwnProfileProvider>
    </SessionProvider>
  );
}

/** Which pages exist for this person. Asking for any other one leads to the first that does. */
function Pages() {
  const { state } = useSession();
  if (state.status === 'loading') return <LoadingScreen />;
  if (state.status === 'failed') return <StartupProblemScreen code={state.code} />;

  const isLoggedIn = state.status === 'logged-in';
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={isLoggedIn}>
        <Stack.Screen name="index" />
        <Stack.Screen name="profile" />
      </Stack.Protected>
      <Stack.Protected guard={!isLoggedIn}>
        <Stack.Screen name="log-in" />
        <Stack.Screen name="sign-up" />
      </Stack.Protected>
    </Stack>
  );
}
