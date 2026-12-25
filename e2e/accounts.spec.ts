import { expect, test, type Page } from '@playwright/test';

import { fillLogIn, newPerson, signUp } from './people';

test('a logged-out person who opens the profile page has to log in', async ({ page }) => {
  await page.goto('/profile');
  await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();
});

test('a new account stays logged in after a reload', async ({ page }) => {
  await signUp(page, newPerson('Dana'));
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Hi, Dana' })).toBeVisible();
});

test('a wrong password says so and keeps the email, and the right one works', async ({
  page,
  browser,
}) => {
  const dana = newPerson('Dana');
  await signUp(page, dana);

  const otherDevice = await (await browser.newContext()).newPage();
  await otherDevice.goto('/log-in');
  await fillLogIn(otherDevice, dana.email, 'wrong-password');
  await expect(otherDevice.getByText("This email and password don't match")).toBeVisible();
  await expect(otherDevice.getByLabel('Email')).toHaveValue(dana.email);

  await fillLogIn(otherDevice, dana.email, dana.password);
  await expect(otherDevice.getByRole('heading', { name: 'Hi, Dana' })).toBeVisible();
});

test('a new name survives an outage, and other devices see it', async ({ page, browser }) => {
  const dana = newPerson('Dana');
  await signUp(page, dana);
  await page.goto('/profile');
  await page.getByLabel('Display name').fill('דנה 🎿');

  await page.context().setOffline(true);
  await page.getByRole('button', { name: 'Save name' }).click();
  await expect(page.getByText("We can't reach the server")).toBeVisible();
  await expect(page.getByLabel('Display name')).toHaveValue('דנה 🎿');

  await page.context().setOffline(false);
  const saved = page.waitForResponse(
    (response) => response.request().method() === 'PATCH' && response.ok(),
  );
  await page.getByRole('button', { name: 'Save name' }).click();
  await saved;

  const otherDevice = await (await browser.newContext()).newPage();
  await otherDevice.goto('/log-in');
  await fillLogIn(otherDevice, dana.email, dana.password);
  await expect(otherDevice.getByRole('heading', { name: 'Hi, דנה 🎿' })).toBeVisible();
});

test('two tabs always show the same person', async ({ page, context }) => {
  await signUp(page, newPerson('Dana'));
  const secondTab = await context.newPage();
  await secondTab.goto('/profile');

  await secondTab.getByRole('button', { name: 'Log out' }).click();
  await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();

  await signUp(secondTab, newPerson('Uri'));
  await expect(page.getByRole('heading', { name: 'Hi, Uri' })).toBeVisible();
});

test("a link that carries someone else's login changes nothing", async ({
  page,
  context,
  browser,
}) => {
  // The attacker logs in on their own device and copies their login.
  const attacker = await (await browser.newContext()).newPage();
  await signUp(attacker, newPerson('Attacker'));
  const login = await attacker.evaluate(() => {
    const stored = Object.keys(localStorage).find((key) => key.endsWith('-auth-token'));
    return JSON.parse(localStorage.getItem(stored!)!) as {
      access_token: string;
      refresh_token: string;
    };
  });
  expect(login.access_token).toBeTruthy();

  await signUp(page, newPerson('Dana'));
  const openedLink = await context.newPage();
  const { access_token, refresh_token } = login;
  const hidden = new URLSearchParams({ access_token, refresh_token, expires_in: '3600' });
  await openedLink.goto(`/#${hidden}&token_type=bearer`);

  await expect(openedLink.getByRole('heading', { name: 'Hi, Dana' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Hi, Dana' })).toBeVisible();
});

test('an address that does not exist leads back to the app', async ({ page }) => {
  await page.goto('/nowhere');
  await expect(page.getByRole('heading', { name: "This page doesn't exist" })).toBeVisible();
  await page.getByRole('link', { name: 'Go to the log-in page' }).click();
  await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();
});

test('logging out and pressing Back shows nothing of the account', async ({ page }) => {
  const dana = newPerson('Dana');
  await signUp(page, dana);
  await page.getByRole('link', { name: 'Profile' }).click();
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();
  await page.goBack();
  await expect(page.getByText(dana.email)).toHaveCount(0);
  await expect(page.getByRole('heading', { name: /^Hi/ })).toHaveCount(0);
});

for (const name of ['Maximiliana Konstantinopolitan-Berg', 'אלכסנדרה בן-דוד קופרשטיין', 'א']) {
  test(`the name "${name}" fits on every screen size`, async ({ page }) => {
    await signUp(page, newPerson(name));
    for (const path of ['/', '/profile']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { name }).first()).toBeVisible();
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 844 });
        // The page redraws a moment after its size changes, so this asks until it's right.
        await expect.poll(() => boxesTooWide(page), `${path} at ${width}px`).toEqual([]);
      }
    }
  });
}

/** The window itself never scrolls, so this looks for any box that is wider than its place. */
function boxesTooWide(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('[role=main], [role=main] *')]
      .filter((box) => box.clientWidth > 0 && box.scrollWidth > box.clientWidth + 1)
      .filter((box) => ['auto', 'scroll', 'hidden'].includes(getComputedStyle(box).overflowX))
      .map((box) => box.textContent.slice(0, 40)),
  );
}
