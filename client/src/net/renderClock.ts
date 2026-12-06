import { INTERP_DELAY_MAX_MS } from '@shared';

/**
 * How far behind the target the render clock may sit before it is snapped
 * forward instead of eased. The target already carries the interpolation
 * buffer (at most `INTERP_DELAY_MAX_MS`), so this is roughly one buffer plus
 * the age margin — the point where the frames being drawn are no longer the
 * ones the buffer chose.
 */
export const RENDER_CLOCK_MAX_LAG_MS = INTERP_DELAY_MAX_MS + 40;

/**
 * Advance the snapshot render clock.
 *
 * The clock tracks the time the remote bodies are sampled at (estimated server
 * time minus the interpolation delay). A re-estimated ping offset can move the
 * target backwards; the clock never rewinds, because replaying old snapshots
 * reads as a flicker. Instead it eases toward the target: it speeds up by at
 * most 18% when behind and drops to 82% when ahead, so the correction is spread
 * over many frames instead of a visible jump or freeze.
 *
 * Easing alone is not enough when the clock is *far* behind, which happens
 * whenever the presentation runs slower than real time: the kill slow-motion
 * (1.2 s at 0.25x) or a backgrounded tab. Recovering 0.9 s at 18% takes five
 * seconds, and for every one of them the player fights against a world older
 * than the host's, where lag compensation (capped at `LAG_COMP_MAX_MS`) can no
 * longer put their bullets where they aimed. So anything beyond
 * `maxLagMs` snaps onto the target in a single frame instead; callers that
 * deliberately crawl the clock (slow-motion) pass `Infinity` and snap when the
 * effect ends.
 */
export function advanceRenderClock(
  current: number,
  target: number,
  deltaMs: number,
  scale = 1,
  maxLagMs = RENDER_CLOCK_MAX_LAG_MS,
): number {
  if (target - current > maxLagMs) return target;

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
