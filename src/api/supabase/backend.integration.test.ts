import { getBackend } from '../index';

// Runs against the real local Supabase: "npm run test:integration".
describe('the app and its real backend', () => {
  it('reads the server clock with the settings that "npm run setup" writes', async () => {
    const serverTime = await getBackend().clock.getServerTime();
    expect(Math.abs(serverTime - Date.now())).toBeLessThan(60_000);
  });
});
