import { BackendError, type ClockPort } from '../ports';
import { TIMEOUT_MS, type AppSupabaseClient } from './client';
import { toBackendError } from './errors';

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
