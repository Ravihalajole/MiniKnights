import { VIEW_H, VIEW_W } from '@shared';

export type ControlKey = 'fire' | 'dash' | 'swap' | 'use';

export interface ControlSlot {
  key: ControlKey;
  x: number;
  y: number;
  r: number;
}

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
 * design centre, which keeps the same edge padding on wide phones.
 */
export function buildControlLayout(
  rightEdge: number,
  scale: number,
  leftHanded: boolean,
): ControlSlot[] {
  const s = controlScale(scale);
  return BASE.map((b) => {
    const x = rightEdge + b.dx * s;
    return {
      key: b.key,
      x: leftHanded ? VIEW_W - x : x,
      y: VIEW_H + b.dy * s,
      r: b.r * s,
    };
  });
}

/** Thumbstick radius for a scale setting. */
export function stickRadius(scale: number): number {
  return 58 * controlScale(scale);
}
