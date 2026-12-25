import { useEffect, useState } from 'react';

import { BackendError, type ClockPort } from '@/api';
import { estimateClockOffset } from '@/core/server-clock';

export type ServerClockState =
  { status: 'loading' } | { status: 'ready'; offsetMs: number } | { status: 'failed' };

/** Asks the server for its time once, and again on every retry. */
export function useServerClock(getClock: () => ClockPort) {
  const [state, setState] = useState<ServerClockState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;

    async function measure() {
      try {
        const sentAt = Date.now();
        const serverTime = await getClock().getServerTime();
        const offsetMs = estimateClockOffset({ sentAt, serverTime, receivedAt: Date.now() });
        if (isCurrent) setState({ status: 'ready', offsetMs });
      } catch (error) {
        const code = error instanceof BackendError ? error.code : 'unknown';
        console.warn(`Could not read the server clock: ${code}`);
        if (isCurrent) setState({ status: 'failed' });
      }
    }
    void measure();

    return () => {
      isCurrent = false;
    };
  }, [getClock, attempt]);

  function retry() {
    setState({ status: 'loading' });
    setAttempt((previous) => previous + 1);
  }

  return { state, retry };
}
