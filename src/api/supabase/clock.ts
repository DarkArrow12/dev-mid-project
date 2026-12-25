import { BackendError, type ClockPort } from '../ports';
import type { AppSupabaseClient } from './client';
import { toBackendError } from './errors';

const TIMEOUT_MS = 10_000;

export function createSupabaseClock(client: AppSupabaseClient): ClockPort {
  return {
    async getServerTime() {
      const { data, error, status } = await client
        .rpc('server_time')
        .abortSignal(AbortSignal.timeout(TIMEOUT_MS));
      if (error) throw toBackendError(status, error);

      const time = Date.parse(data);
      if (Number.isNaN(time)) throw new BackendError('unexpected');
      return time;
    },
  };
}
