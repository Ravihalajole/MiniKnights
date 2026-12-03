import { advanceRenderClock } from '../src/net/renderClock';

describe('render clock', () => {
  it('advances with the frame delta when it is behind the server estimate', () => {
    const next = advanceRenderClock(1000, 5000, 16);
    expect(next).toBeGreaterThan(1016);
    expect(next).toBeLessThan(1020);
  });

  it('never runs ahead of the server estimate', () => {
    // Catching up may speed the clock up, but it must not overshoot the target.
    expect(advanceRenderClock(990, 1000, 16, 1.9)).toBe(1000);
  });

  it('keeps moving forward when a ping re-estimate lowers the target', () => {
    // The old code froze here; the clock now eases down so the target can
    // catch up without replaying snapshots in reverse.
    const next = advanceRenderClock(2000, 1900, 16);
    expect(next).toBeGreaterThan(2000);
    expect(next).toBeLessThan(2016);
    const slow = advanceRenderClock(2000, 1900, 16, 0.25);
    expect(slow).toBeGreaterThan(2000);
    expect(slow).toBeLessThan(next);
  });

  it('keeps advancing at the slow-motion scale during a boss death', () => {
    const next = advanceRenderClock(1000, 5000, 16, 0.25);
    expect(next).toBeGreaterThan(1004);
    expect(next).toBeLessThan(1005);
  });
});
