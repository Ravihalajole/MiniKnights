import { advanceRenderClock } from '../src/net/renderClock';

describe('render clock', () => {
  it('advances with the frame delta when it is behind the server estimate', () => {
    expect(advanceRenderClock(1000, 5000, 16)).toBeCloseTo(1016, 6);
  });

  it('never runs ahead of the server estimate', () => {
    // Catching up may speed the clock up, but it must not overshoot the target.
    expect(advanceRenderClock(990, 1000, 16, 1.9)).toBe(1000);
  });

  it('never moves backwards when a ping re-estimate lowers the target', () => {
    // The old code took the min() here and replayed old snapshots in reverse.
    expect(advanceRenderClock(2000, 1900, 16)).toBe(2000);
    expect(advanceRenderClock(2000, 1900, 16, 0.25)).toBe(2000);
  });

  it('keeps advancing at the slow-motion scale during a boss death', () => {
    expect(advanceRenderClock(1000, 5000, 16, 0.25)).toBeCloseTo(1004, 6);
  });
});
