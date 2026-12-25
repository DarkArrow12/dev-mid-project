import { estimateClockOffset } from './server-clock';

describe('estimateClockOffset', () => {
  it('is zero when the phone and the server agree', () => {
    expect(estimateClockOffset({ sentAt: 1000, serverTime: 1100, receivedAt: 1200 })).toBe(0);
  });

  it('is positive when the phone clock is behind the server', () => {
    expect(estimateClockOffset({ sentAt: 1000, serverTime: 6100, receivedAt: 1200 })).toBe(5000);
  });

  it('is negative when the phone clock is ahead of the server', () => {
    expect(estimateClockOffset({ sentAt: 10_000, serverTime: 7100, receivedAt: 10_200 })).toBe(
      -3000,
    );
  });
});
