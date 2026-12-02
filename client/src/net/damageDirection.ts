/**
 * Angle from the local player to an incoming damage source. Returns null for
 * contact damage that has no usable direction (spikes, lava, chasm), so the
 * HUD only draws a marker for an actual shot.
 */
export function incomingAngle(
  srcX: number,
  srcY: number,
  playerX: number,
  playerY: number,
): number | null {
  const dx = srcX - playerX;
  const dy = srcY - playerY;
  if (Math.hypot(dx, dy) < 12) return null;
  return Math.atan2(dy, dx);
}
