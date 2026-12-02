export const TAU = Math.PI * 2;

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function clamp01(v: number): number {
  return clamp(v, 0, 1);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpAngle(a: number, b: number, t: number): number {
  let d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI;
  return a + d * t;
}

export function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

export function distSq(ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  return dx * dx + dy * dy;
}

/** Returns a unit vector. Zero input returns (0,0). */
export function normalize(x: number, y: number): { x: number; y: number } {
  const len = Math.hypot(x, y);
  if (len < 1e-6) return { x: 0, y: 0 };
  return { x: x / len, y: y / len };
}

/** Clamps the vector to unit length (used for analog input). */
export function clampVec(x: number, y: number): { x: number; y: number } {
  const len = Math.hypot(x, y);
  if (len > 1) return { x: x / len, y: y / len };
  return { x, y };
}

export function angleDiff(a: number, b: number): number {
  return ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI;
}

export function angleTo(ax: number, ay: number, bx: number, by: number): number {
  return Math.atan2(by - ay, bx - ax);
}

export function approach(current: number, target: number, maxDelta: number): number {
  if (current < target) return Math.min(current + maxDelta, target);
  return Math.max(current - maxDelta, target);
}

export function smoothstep(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

export interface AimTarget {
  x: number;
  y: number;
}

/**
 * Snap `aim` onto the nearest target inside a narrow cone. Used by the small
 * manual-aim assist: a target within `maxAngle` (and `maxRange`) is hit
 * exactly, otherwise the aim is returned untouched. Targets already behind the
 * player can never match because the angular test uses the wrapped difference.
 */
export function assistAim(
  aim: number,
  originX: number,
  originY: number,
  targets: Iterable<AimTarget>,
  maxAngle: number,
  maxRange = Number.POSITIVE_INFINITY,
): number {
  let best = aim;
  let bestDiff = maxAngle;
  const maxSq = maxRange * maxRange;
  for (const t of targets) {
    const dx = t.x - originX;
    const dy = t.y - originY;
    if (dx * dx + dy * dy > maxSq) continue;
    const a = Math.atan2(dy, dx);
    const diff = Math.abs(angleDiff(aim, a));
    if (diff <= bestDiff) {
      bestDiff = diff;
      best = a;
    }
  }
  return best;
}
