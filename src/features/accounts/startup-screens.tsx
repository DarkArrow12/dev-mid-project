import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import type { BackendErrorCode } from '@/api';
import { ScreenFrame } from '@/components/screen-frame';
import { TextLink } from '@/components/text-link';
import { colors, space, type } from '@/theme/theme';

import { problemText } from './problems';
import { useSession } from './session-provider';

const SLOW_AFTER_MS = 10_000;

/** Before we know who is logged in. Same colour as the sky of every page, so nothing flashes. */
export function LoadingScreen() {
  const [isSlow, setIsSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.loading}>
      <ActivityIndicator size="large" color={colors.snow} aria-label="Opening the app" />
      <Text role="status" style={styles.slow}>
        {isSlow &&
          'This is taking longer than usual. Check your connection. If nothing changes, close the app and open it again.'}
      </Text>
    </View>
  );
}

/** The app can't start, for example because this computer was never set up. */
export function StartupProblemScreen({ code }: { code: BackendErrorCode }) {
  return (
    <ScreenFrame
      header={
        <View style={styles.header}>
          <Text role="heading" style={styles.title}>
            The app can&apos;t start
          </Text>
        </View>
      }
    >
      <Text style={styles.text}>{problemText[code]}</Text>
    </ScreenFrame>
  );
}

/** For an address that doesn't exist, such as a mistyped link. */
export function NotFoundScreen() {
  const { state } = useSession();
  return (
    <ScreenFrame
      title="Page not found"
      header={
        <View style={styles.header}>
          <Text role="heading" style={styles.title}>
            This page doesn&apos;t exist
          </Text>
        </View>
      }
    >
      <Text style={styles.text}>The link may be mistyped, or the page has moved.</Text>
      {state.status === 'logged-in' ? (
        <TextLink label="Go to the home page" href="/" move="replace" />
      ) : (
        <TextLink label="Go to the log-in page" href="/log-in" move="replace" />
      )}
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ink,
  },
  slow: {
    ...type.body,
    maxWidth: 360,
    minHeight: 96,
    margin: space.l,
    color: colors.snow,
    textAlign: 'center',
  },
  header: { padding: space.l, paddingTop: space.xxl },
  title: { ...type.hero, color: colors.snow },
  text: { ...type.body, color: colors.ink },
});
