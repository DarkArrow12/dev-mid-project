import { Button } from '@/components/button';
import { FormMessage } from '@/components/form-message';
import { ScreenFrame } from '@/components/screen-frame';
import { TextField } from '@/components/text-field';
import { TextLink } from '@/components/text-link';

import { FormLayout, OtherWayIn } from './form-layout';
import { checkEmail, checkPassword } from './problems';
import { useSession } from './session-provider';
import { SlopeHeader } from './slope-header';
import type { PersonOnSlope } from './slope-scene';
import { useForm } from './use-form';

const friends: PersonOnSlope[] = [
  { name: 'Maya', spot: 'onRed' },
  { name: 'Tom', spot: 'onBlue' },
  { name: 'Yael', spot: 'onGreen' },
  { name: 'Leo', spot: 'nearStation' },
];

export function LogInScreen() {
  const { getAccounts } = useSession();
  const form = useForm({
    initial: { email: '', password: '' },
    check: ({ email, password }) => ({
      email: checkEmail(email),
      password: checkPassword(password),
    }),
    send: ({ email, password }) => getAccounts().logIn({ email: email.trim(), password }),
  });

  return (
    <ScreenFrame
      title="Log in"
      header={<SlopeHeader title={'Find your friends\non the mountain'} people={friends} />}
    >
      <FormLayout>
        <TextField
          label="Email"
          {...form.field('email')}
          keyboardType="email-address"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect={false}
          enterKeyHint="go"
        />
        <TextField
          label="Password"
          {...form.field('password')}
          isPassword
          autoComplete="current-password"
          autoCapitalize="none"
          autoCorrect={false}
          enterKeyHint="go"
        />
        {form.formProblem && <FormMessage text={form.formProblem} />}
        <Button label="Log in" busyLabel="Logging in…" isBusy={form.isBusy} onPress={form.submit} />
      </FormLayout>
      <OtherWayIn question="New here?">
        <TextLink label="Create an account" href="/sign-up" move="replace" />
      </OtherWayIn>
    </ScreenFrame>
  );
}
