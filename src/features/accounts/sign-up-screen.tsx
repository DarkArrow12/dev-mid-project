import { Button } from '@/components/button';
import { FormMessage } from '@/components/form-message';
import { ScreenFrame } from '@/components/screen-frame';
import { TextField } from '@/components/text-field';
import { TextLink } from '@/components/text-link';

import { FormLayout, OtherWayIn } from './form-layout';
import {
  checkDisplayName,
  checkEmail,
  checkNewPassword,
  cleanDisplayName,
  MIN_PASSWORD_LENGTH,
} from './problems';
import { useSession } from './session-provider';
import { SlopeHeader } from './slope-header';
import { useForm } from './use-form';

export function SignUpScreen() {
  const { getAccounts } = useSession();
  const form = useForm({
    initial: { displayName: '', email: '', password: '' },
    check: ({ displayName, email, password }) => ({
      displayName: checkDisplayName(displayName),
      email: checkEmail(email),
      password: checkNewPassword(password),
    }),
    send: ({ displayName, email, password }) =>
      getAccounts().signUp({
        displayName: cleanDisplayName(displayName),
        email: email.trim(),
        password,
      }),
  });

  return (
    <ScreenFrame
      title="Create an account"
      header={
        <SlopeHeader
          title={'Join your friends\non the mountain'}
          people={[
            { name: 'Maya', spot: 'onRed' },
            { name: 'Tom', spot: 'onBlue' },
            { name: 'Yael', spot: 'onGreen' },
            // Your own disc gets its letter while you type your name.
            { name: form.values.displayName, spot: 'nearStation', isYou: true },
          ]}
        />
      }
    >
      <FormLayout>
        <TextField
          label="Display name"
          hint="Your friends see this name on the map."
          {...form.field('displayName')}
          autoComplete="name"
          autoCapitalize="words"
          autoCorrect={false}
          enterKeyHint="go"
        />
        <TextField
          label="Email"
          {...form.field('email')}
          keyboardType="email-address"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect={false}
          enterKeyHint="go"
        />
        <TextField
          label="Password"
          hint={`${MIN_PASSWORD_LENGTH} or more characters.`}
          {...form.field('password')}
          isPassword
          autoComplete="new-password"
          autoCapitalize="none"
          autoCorrect={false}
          enterKeyHint="go"
        />
        {form.formProblem && <FormMessage text={form.formProblem} />}
        <Button
          label="Create account"
          busyLabel="Creating account…"
          isBusy={form.isBusy}
          onPress={form.submit}
        />
      </FormLayout>
      <OtherWayIn question="Already have an account?">
        <TextLink label="Log in" href="/log-in" move="replace" />
      </OtherWayIn>
    </ScreenFrame>
  );
}
