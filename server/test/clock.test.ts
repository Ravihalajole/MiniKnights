import { serverMs } from '../src/util/clock';

describe('serverMs', () => {
  it('reads like epoch milliseconds', () => {
    // It is derived from performance.now(), but the client compares it with
    // `serverTime` from welcome/pong, so a wrong origin would break every
    // timeline by years. Keep the two within a plausible amount.
    expect(Math.abs(serverMs() - Date.now())).toBeLessThan(5000);
  });

  it('never goes backwards', () => {
    let last = serverMs();
    for (let i = 0; i < 500; i++) {
      const now = serverMs();
      expect(now).toBeGreaterThanOrEqual(last);
      last = now;
    }
  });

  it('keeps advancing while only the wall clock is moved', () => {
    const before = serverMs();
    const realNow = Date.now;
    try {
      // A phone that syncs its clock jumps. Snapshots carry serverMs(), so the
      // client's render clock must be immune to it.
      Date.now = () => realNow() + 60_000;
      const after = serverMs();
      expect(after).toBeGreaterThanOrEqual(before);
      expect(after - before).toBeLessThan(1000);
    } finally {
      Date.now = realNow;
    }
  });
});
