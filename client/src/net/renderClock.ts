/**
 * Advance the snapshot render clock.
 *
 * The clock tracks the time the remote bodies are sampled at (estimated server
 * time minus the interpolation delay). A re-estimated ping offset can move the
 * target backwards; the clock never rewinds, because replaying old snapshots
 * reads as a flicker. Instead it eases toward the target: it speeds up by at
 * most 18% when behind and drops to 82% when ahead, so the correction is spread
 * over many frames instead of a visible jump or freeze.
 */
export function advanceRenderClock(
  current: number,
  target: number,
  deltaMs: number,
  scale = 1,
): number {
  const error = target - current;
  // Proportional correction with a small deadband, capped at ±18%.
  let correction = 0;
  if (error > 8) correction = Math.min(0.18, error / 700);
  else if (error < -8) correction = Math.max(-0.18, error / 700);

  const rate = Math.max(0.05, scale * (1 + correction));
  const next = current + deltaMs * rate;

  // When catching up, never render past the target. When the target fell
  // behind, keep moving forward (slowly) so the target can catch up.
  if (target > current) return Math.min(next, target);
  return Math.max(current, next);
}
