import { VIEW_H, VIEW_W } from '@shared';

export type ControlKey = 'fire' | 'dash' | 'swap' | 'use';

export interface ControlSlot {
  key: ControlKey;
  x: number;
  y: number;
  r: number;
}

export interface ControlOffset {
  x: number;
  y: number;
}

export type ControlOffsets = Partial<Record<ControlKey, ControlOffset>>;

/** Base layout, anchored to the bottom-right of the 960-wide design screen. */
const BASE: (Omit<ControlSlot, 'x' | 'y'> & { dx: number; dy: number })[] = [
  { key: 'fire', dx: -84, dy: -88, r: 46 },
  { key: 'dash', dx: -190, dy: -82, r: 36 },
  { key: 'swap', dx: -88, dy: -196, r: 30 },
  { key: 'use', dx: -186, dy: -178, r: 30 },
];

export const MIN_CONTROL_SCALE = 0.75;
export const MAX_CONTROL_SCALE = 1.3;

export function controlScale(scale: number): number {
  if (!Number.isFinite(scale)) return 1;
  return Math.min(MAX_CONTROL_SCALE, Math.max(MIN_CONTROL_SCALE, scale));
}

/**
 * Build the touch button layout for a screen whose gameplay area ends at
 * `rightEdge`. `scale` grows the buttons and their spacing together so they
 * never overlap; `leftHanded` mirrors the whole cluster around the 960 px
 * design centre; `offsets` nudges individual buttons from their default slot.
 * Every button is clamped fully on-screen, even with a stale saved offset.
 */
export function buildControlLayout(
  rightEdge: number,
  scale: number,
  leftHanded: boolean,
  offsets: ControlOffsets = {},
): ControlSlot[] {
  const s = controlScale(scale);
  const minX = VIEW_W - rightEdge; // left screen edge in centred UI space
  const maxX = rightEdge; // right screen edge
  return BASE.map((b) => {
    const offset = offsets[b.key];
    const ox = offset && Number.isFinite(offset.x) ? offset.x : 0;
    const oy = offset && Number.isFinite(offset.y) ? offset.y : 0;
    const r = b.r * s;
    const baseX = rightEdge + b.dx * s + ox;
    const baseY = VIEW_H + b.dy * s + oy;
    const x = leftHanded ? VIEW_W - baseX : baseX;
    return {
      key: b.key,
      x: Math.min(maxX - r - 4, Math.max(minX + r + 4, x)),
      y: Math.min(VIEW_H - r - 4, Math.max(r + 4, baseY)),
      r,
    };
  });
}

/** Thumbstick radius for a scale setting. */
export function stickRadius(scale: number): number {
  return 58 * controlScale(scale);
}
