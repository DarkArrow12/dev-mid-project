import type { Page } from '@playwright/test';

export interface Person {
  name: string;
  email: string;
  password: string;
}

/** A new person every time, so the tests can run again and again on the same database. */
export function newPerson(name: string): Person {
  return { name, email: `e2e-${crypto.randomUUID()}@example.com`, password: 'snow-snow-1' };
}

export async function signUp(page: Page, person: Person) {
  await page.goto('/sign-up');
  await page.getByLabel('Display name').fill(person.name);
  await page.getByLabel('Email').fill(person.email);
  await page.getByLabel('Password', { exact: true }).fill(person.password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.getByRole('heading', { name: `Hi, ${person.name}` }).waitFor();
}

export async function fillLogIn(page: Page, email: string, password: string) {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
}
