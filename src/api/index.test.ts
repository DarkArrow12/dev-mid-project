import { BackendError, getBackend } from './index';

describe('getBackend', () => {
  it('reports missing settings as the app own error', () => {
    const saved = { ...process.env };
    delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    delete process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    try {
      let caught: unknown;
      try {
        getBackend();
      } catch (error) {
        caught = error;
      }
      expect(caught).toBeInstanceOf(BackendError);
      expect(caught).toMatchObject({ code: 'misconfigured' });
    } finally {
      process.env = saved;
    }
  });
});
