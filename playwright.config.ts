import { defineConfig, devices } from '@playwright/test';

// Tests that use the whole app like a person would. They need the local database: "npm run setup".
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 3,
  // A test that passes only on the second try is broken, so there are no retries.
  retries: 0,
  forbidOnly: !!process.env.CI,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://localhost:8081',
    viewport: { width: 390, height: 844 },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm start',
    url: 'http://localhost:8081',
    env: { CI: '1' },
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
