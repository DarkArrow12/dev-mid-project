/** One question to the server about its time. All values are milliseconds since 1970 (UTC). */
export interface ClockSample {
  /** Phone time when the question was sent. */
  sentAt: number;
  /** What the server answered. */
  serverTime: number;
  /** Phone time when the answer arrived. */
  receivedAt: number;
}

/**
 * How many milliseconds to add to the phone's clock to get the server's time.
 * Assumes the answer was written halfway between sending and receiving.
 */
export function estimateClockOffset({ sentAt, serverTime, receivedAt }: ClockSample): number {
  return serverTime - (sentAt + receivedAt) / 2;
}
