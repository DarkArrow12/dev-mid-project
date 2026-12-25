import { StyleSheet, Text, View } from 'react-native';

import type { Profile } from '@/api';
import { Button } from '@/components/button';
import { FormMessage } from '@/components/form-message';
import { ScreenFrame } from '@/components/screen-frame';
import { TextField } from '@/components/text-field';
import { TextLink } from '@/components/text-link';
import { colors, space, type } from '@/theme/theme';

import { FormLayout } from './form-layout';
import { useOwnProfile } from './own-profile-provider';
import { checkDisplayName, cleanDisplayName, problemText } from './problems';
import { ProfileProblem } from './profile-problem';
import { useSession } from './session-provider';
import { SlopeHeader } from './slope-header';
import { useForm } from './use-form';

export function ProfileScreen() {
  const { state } = useOwnProfile();
  const name = state.status === 'ready' ? state.profile.displayName : '';

  return (
    <ScreenFrame
      title="Profile"
      header={
        <SlopeHeader
          title={name === '' ? 'Your profile' : name}
          link={<TextLink label="Back to home" href="/" move="back" on="sky" />}
          people={[{ name, spot: 'nearStation', isYou: true }]}
        />
      }
    >
      {state.status === 'loading' && <Text style={styles.quiet}>Loading your profile…</Text>}
      {state.status === 'failed' && <ProfileProblem code={state.code} />}
      {state.status === 'ready' && <NameForm key={state.profile.userId} profile={state.profile} />}
      <Login />
    </ScreenFrame>
  );
}

function NameForm({ profile }: { profile: Profile }) {
  const { unsavedName, saveDisplayName } = useOwnProfile();
  const form = useForm({
    initial: { displayName: unsavedName?.displayName ?? profile.displayName },
    check: ({ displayName }) => ({ displayName: checkDisplayName(displayName) }),
    async send({ displayName }) {
      const name = cleanDisplayName(displayName);
      // The same name is already saved, so there is nothing to send.
      if (name !== profile.displayName) await saveDisplayName(name);
    },
    isStillSending: unsavedName !== undefined && unsavedName.code === undefined,
  });
  const isUnchanged = cleanDisplayName(form.values.displayName) === profile.displayName;
  // The second one is from before this page was reopened.
  const problem = form.formProblem ?? (unsavedName?.code && problemText[unsavedName.code]);

  return (
    <FormLayout>
      <TextField
        label="Display name"
        hint="Your friends see this name on the map."
        {...form.field('displayName')}
        autoComplete="name"
        autoCapitalize="words"
        autoCorrect={false}
        enterKeyHint="done"
      />
      {problem && !form.isBusy && <FormMessage text={problem} />}
      <Button label="Save name" busyLabel="Saving…" isBusy={form.isBusy} onPress={form.submit} />
      {/* Always on the page, because a screen reader announces changes only in a place it knows. */}
      <Text role="status" style={styles.saved}>
        {form.isSent && isUnchanged ? 'Name saved.' : ''}
      </Text>
    </FormLayout>
  );
}

/** Your email and the way out. Works even when the profile can't be read. */
function Login() {
  const { state, getAccounts } = useSession();
  const form = useForm({ initial: {}, check: () => ({}), send: () => getAccounts().logOut() });
  if (state.status !== 'logged-in') return null;

  return (
    <View style={styles.login}>
      <View>
        <Text style={styles.label}>Email</Text>
        <Text style={styles.email}>{state.session.email}</Text>
        <Text style={styles.quiet}>Only you can see this.</Text>
      </View>
      {form.formProblem && <FormMessage text={form.formProblem} />}
      <Button
        label="Log out"
        busyLabel="Logging out…"
        kind="quiet"
        isBusy={form.isBusy}
        onPress={form.submit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  saved: { ...type.label, minHeight: 22, color: colors.ink },
  login: {
    gap: space.m,
    paddingTop: space.l,
    borderTopWidth: 2,
    borderTopColor: colors.snowShadow,
  },
  label: { ...type.label, color: colors.ink },
  email: { ...type.body, color: colors.ink },
  quiet: { ...type.small, color: colors.inkSoft },
});
