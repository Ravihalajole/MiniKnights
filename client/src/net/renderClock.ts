/**
 * Advance the snapshot render clock.
 *
 * The clock tracks the estimated server time so remote bodies render the
 * mode's interp delay in the past. A re-estimated ping offset can move that
 * estimate backwards; letting the render clock follow it replayed the last
 * snapshots in reverse, which read as characters flickering. The clock may
 * speed up or slow down to catch up, but it never goes backwards.
 */
export function advanceRenderClock(
  current: number,
  target: number,
  deltaMs: number,
  scale = 1,
): number {
  const next = current + deltaMs * scale;
  return Math.max(current, Math.min(next, target));
}
