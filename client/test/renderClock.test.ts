import { advanceRenderClock } from '../src/net/renderClock';

describe('render clock', () => {
  it('advances with the frame delta when it is behind the server estimate', () => {
    const next = advanceRenderClock(1000, 1020, 16);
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
    const next = advanceRenderClock(1000, 1020, 16, 0.25, Infinity);
    expect(next).toBeGreaterThan(1004);
    expect(next).toBeLessThan(1005);
  });

  it('snaps onto the target after falling more than a buffer behind', () => {
    // A crawl (slow-motion) or a backgrounded tab lets the target run away.
    // Easing back at 18% would take seconds of fighting a stale world.
    expect(advanceRenderClock(1000, 1900, 16)).toBe(1900);
    // Inside one buffer it still eases, never jumps.
    expect(advanceRenderClock(1000, 1180, 16)).toBeLessThan(1180);
  });

  it('crawls while asked to, then returns to real time in one step', () => {
    const crawling = advanceRenderClock(1000, 1900, 16, 0.25, Infinity);
    expect(crawling).toBeGreaterThan(1003);
    expect(crawling).toBeLessThan(1005);
    // The effect ended: the next frame is back on the target, not seconds
    // behind it, so lag compensation lines up with what is on screen again.
    expect(advanceRenderClock(crawling, 1916, 16)).toBe(1916);
  });
});
