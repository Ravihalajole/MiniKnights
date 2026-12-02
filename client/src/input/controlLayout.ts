import { VIEW_H, VIEW_W } from '@shared';

export type ControlKey = 'dash' | 'swap' | 'use';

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

type BaseSlot = Omit<ControlSlot, 'x' | 'y'> & { dx: number; dy: number };

/**
 * Where the action buttons sit.
 * - `radar`: PvP, tucked under the top-right radar so the aim thumb is free.
 * - `corner`: co-op, the classic bottom-right cluster next to the thumb.
 */
export type ActionBand = 'radar' | 'corner';

// Dash sits in the old fire-button slot, where the right thumb already rests.
const DASH: BaseSlot = { key: 'dash', dx: -84, dy: -88, r: 42 };

const ACTIONS: Record<ActionBand, BaseSlot[]> = {
  radar: [
    { key: 'use', dx: -70, dy: -404, r: 30 },
    { key: 'swap', dx: -142, dy: -404, r: 26 },
  ],
  corner: [
    { key: 'use', dx: -186, dy: -178, r: 30 },
    { key: 'swap', dx: -88, dy: -196, r: 30 },
  ],
};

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
 * design centre; `offsets` nudges individual buttons from their default slot;
 * `band` picks the PvP radar row or the co-op corner cluster.
 * Every button is clamped fully on-screen, even with a stale saved offset.
 */
export function buildControlLayout(
  rightEdge: number,
  scale: number,
  leftHanded: boolean,
  offsets: ControlOffsets = {},
  band: ActionBand = 'radar',
): ControlSlot[] {
  const s = controlScale(scale);
  const minX = VIEW_W - rightEdge; // left screen edge in centred UI space
  const maxX = rightEdge; // right screen edge
  const base = [DASH, ...ACTIONS[band]];
  return base.map((b) => {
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

/**
 * Collapse saved offsets back onto the visible edge.
 *
 * The layout clamps every button on-screen, so a stale offset can keep hidden
 * slack: the button looks placed, but the first drag has to eat the invisible
 * part before it moves. Rewriting each offset to the displacement actually
 * shown removes that slack. The result is stable — running this twice returns
 * the same offsets, so reopening the editor never drifts the buttons.
 */
export function normalizeControlOffsets(
  rightEdge: number,
  scale: number,
  leftHanded: boolean,
  offsets: ControlOffsets,
  band: ActionBand = 'radar',
): ControlOffsets {
  const base = buildControlLayout(rightEdge, scale, leftHanded, {}, band);
  const shown = buildControlLayout(rightEdge, scale, leftHanded, offsets, band);
  const out: ControlOffsets = {};
  for (const b of base) {
    const slot = shown.find((x) => x.key === b.key);
    if (!slot) continue;
    const dx = slot.x - b.x;
    const dy = slot.y - b.y;
    const x = Math.round(leftHanded ? -dx : dx);
    const y = Math.round(dy);
    if (x !== 0 || y !== 0) out[b.key] = { x, y };
  }
  return out;
}

/** Thumbstick radius for a scale setting. */
export function stickRadius(scale: number): number {
  return 58 * controlScale(scale);
}
