import { StyleSheet, Text, View } from 'react-native';

import { ScreenFrame } from '@/components/screen-frame';
import { TextLink } from '@/components/text-link';
import { colors, space, type } from '@/theme/theme';

import { useOwnProfile } from './own-profile-provider';
import { ProfileProblem } from './profile-problem';
import { SlopeHeader } from './slope-header';

export function HomeScreen() {
  const { state } = useOwnProfile();
  const name = state.status === 'ready' ? state.profile.displayName : '';

  return (
    <ScreenFrame
      title="Home"
      header={
        <SlopeHeader
          title={name === '' ? 'Hi there' : `Hi, ${name}`}
          link={<TextLink label="Profile" href="/profile" on="sky" />}
          people={[
            { name, spot: 'nearStation', isYou: true },
            // Places kept for the friends of the first trip.
            { name: '', spot: 'onRed' },
            { name: '', spot: 'onBlue' },
            { name: '', spot: 'onGreen' },
          ]}
        />
      }
    >
      {state.status === 'failed' ? <ProfileProblem code={state.code} /> : <NoTrips />}
    </ScreenFrame>
  );
}

function NoTrips() {
  return (
    <View style={styles.empty}>
      <Text role="heading" aria-level={2} style={styles.title}>
        No trips yet
      </Text>
      <Text style={styles.text}>
        Soon you&apos;ll create a trip here, invite your friends and see each other on the slopes.
        We&apos;re still building that part. Your account is ready for it.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { gap: space.s },
  title: { ...type.title, color: colors.ink },
  text: { ...type.body, color: colors.inkSoft },
});
