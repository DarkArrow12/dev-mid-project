import { StyleSheet, View } from 'react-native';

import type { BackendErrorCode } from '@/api';
import { Button } from '@/components/button';
import { FormMessage } from '@/components/form-message';
import { space } from '@/theme/theme';

import { useOwnProfile } from './own-profile-provider';
import { problemText } from './problems';

/** Shown on home and on the profile page when your own profile can't be read. */
export function ProfileProblem({ code }: { code: BackendErrorCode }) {
  const { retry } = useOwnProfile();
  return (
    <View style={styles.problem}>
      <FormMessage text={problemText[code]} />
      <Button label="Try again" kind="quiet" onPress={retry} />
    </View>
  );
}

const styles = StyleSheet.create({ problem: { gap: space.m } });
