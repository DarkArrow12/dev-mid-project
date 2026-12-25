/**
 * What the app needs from a backend, in the app's own words.
 * Screens depend on these interfaces, never on Supabase. Each feature adds its own port here.
 */
export interface ClockPort {
  /** The backend's current time, in milliseconds since 1970 (UTC). */
  getServerTime(): Promise<number>;
}

export interface Backend {
  clock: ClockPort;
}

export type BackendErrorCode = 'unavailable' | 'unexpected';

/** The only error type that leaves src/api. It never carries backend details to a screen. */
export class BackendError extends Error {
  constructor(
    readonly code: BackendErrorCode,
    options?: { cause?: unknown },
  ) {
    super(`Backend error: ${code}`, options);
    this.name = 'BackendError';
  }
}
