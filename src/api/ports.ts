/**
 * What the app needs from a backend, in the app's own words.
 * Screens depend on these interfaces, never on Supabase. Each feature adds its own port here.
 */
export interface ClockPort {
  /** The backend's current time, in milliseconds since 1970 (UTC). */
  getServerTime(): Promise<number>;
}

/** The person who is logged in on this device. */
export interface Session {
  userId: string;
  email: string;
}

/** What other people may see about a person. Never their email. */
export interface Profile {
  userId: string;
  displayName: string;
}

export interface AccountPort {
  /** Creates the account and logs in. Errors: email-taken, invalid-email, weak-password. */
  signUp(input: { email: string; password: string; displayName: string }): Promise<void>;
  /** Errors: wrong-login. It never says which of the two was wrong. */
  logIn(input: { email: string; password: string }): Promise<void>;
  /** Logs out on this device only. Afterwards the device is logged out even if the backend is down. */
  logOut(): Promise<void>;
  /**
   * Calls the listener once with the current session, then after every change, also one made in
   * another tab. Null means logged out. Returns a function that stops listening.
   */
  onSessionChange(listener: (session: Session | null) => void): () => void;
  /**
   * Both profile calls say whose profile they mean, because another tab may have logged in as
   * someone else. If that person isn't the one logged in any more, the error is logged-out.
   */
  getOwnProfile(userId: string): Promise<Profile>;
  /** Saves a name that already passed parseDisplayName. Errors: invalid-display-name. */
  updateDisplayName(userId: string, displayName: string): Promise<Profile>;
}

export interface Backend {
  clock: ClockPort;
  accounts: AccountPort;
}

export type BackendErrorCode =
  /** No answer, or the backend is failing. Trying again can help. */
  | 'unavailable'
  /** Too many tries in a short time. */
  | 'rate-limited'
  /** This computer's settings are missing: run "npm run setup". */
  | 'misconfigured'
  | 'wrong-login'
  | 'email-taken'
  | 'invalid-email'
  | 'weak-password'
  | 'invalid-display-name'
  /** The login ended, so the request was refused. */
  | 'logged-out'
  /** Anything else. It's a bug or a refused request. */
  | 'unexpected';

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
