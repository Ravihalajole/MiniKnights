import { describe, expect, it } from 'vitest';
import { VIEW_H, VIEW_W } from '@shared';
import {
  MAX_CONTROL_SCALE,
  MIN_CONTROL_SCALE,
  buildControlLayout,
  controlScale,
  normalizeControlOffsets,
  stickRadius,
} from '../src/input/controlLayout';

function byKey(
  rightEdge: number,
  scale = 1,
  leftHanded = false,
  offsets: Parameters<typeof buildControlLayout>[3] = {},
) {
  const list = buildControlLayout(rightEdge, scale, leftHanded, offsets);
  return Object.fromEntries(list.map((b) => [b.key, b]));
}

describe('touch control layout', () => {
  it('keeps dash at the old fire slot and the action buttons under the radar', () => {
    const b = byKey(VIEW_W);
    expect(b.dash?.x).toBe(VIEW_W - 84);
    expect(b.dash?.y).toBe(VIEW_H - 88);
    expect(b.dash?.r).toBe(42);
    expect(b.use?.x).toBe(VIEW_W - 70);
    expect(b.use?.y).toBe(136);
    expect(b.swap?.x).toBe(VIEW_W - 142);
    expect(b.swap?.y).toBe(136);
    expect(b.fire).toBeUndefined();
  });

  it('keeps the co-op action cluster in the bottom-right corner', () => {
    const list = buildControlLayout(VIEW_W, 1, false, {}, 'corner');
    const b = Object.fromEntries(list.map((x) => [x.key, x]));
    expect(b.use?.x).toBe(VIEW_W - 186);
    expect(b.use?.y).toBe(VIEW_H - 178);
    expect(b.swap?.x).toBe(VIEW_W - 88);
    expect(b.swap?.y).toBe(VIEW_H - 196);
    expect(b.dash?.x).toBe(VIEW_W - 84);
    expect(b.dash?.y).toBe(VIEW_H - 88);
  });

  it('keeps the same edge padding on a wide phone', () => {
    const wide = 1280;
    const inset = (wide - VIEW_W) / 2;
    const b = byKey(wide - inset);
    expect(wide - inset - (b.dash?.x ?? 0)).toBeCloseTo(84, 4);
    expect((b.swap?.x ?? 0) + inset).toBeGreaterThan(0);
  });

  it('mirrors the cluster for left-handed play', () => {
    const b = byKey(VIEW_W, 1, true);
    expect(b.dash?.x).toBe(84);
    expect(b.swap?.x).toBe(142);
    expect(b.use?.x).toBe(70);
  });

  it('keeps left-handed edge padding on wide screens', () => {
    const wide = 1280;
    const inset = (wide - VIEW_W) / 2;
    const b = byKey(wide - inset, 1, true);
    expect((b.dash?.x ?? 0) - -inset).toBeCloseTo(84, 4);
  });

  it('scales radii and spacing together', () => {
    const normal = byKey(VIEW_W, 1);
    const large = byKey(VIEW_W, 1.18);
    expect(large.dash?.r).toBeCloseTo(42 * 1.18, 4);
    expect((normal.use?.x ?? 0) - (normal.dash?.x ?? 0)).toBeCloseTo(14, 4);
    expect((large.use?.x ?? 0) - (large.dash?.x ?? 0)).toBeCloseTo(14 * 1.18, 4);
  });

  it('nudges individual buttons from their default slot', () => {
    const b = byKey(VIEW_W, 1, false, { dash: { x: -40, y: -20 } });
    expect(b.dash?.x).toBe(VIEW_W - 84 - 40);
    expect(b.dash?.y).toBe(VIEW_H - 88 - 20);
  });

  it('mirrors the custom offset with the cluster', () => {
    const b = byKey(VIEW_W, 1, true, { dash: { x: -40, y: 0 } });
    expect(b.dash?.x).toBe(124);
  });

  it('clamps dragged buttons fully on screen', () => {
    const right = byKey(VIEW_W, 1, false, { dash: { x: 400, y: 400 } });
    expect(right.dash?.x).toBe(VIEW_W - 42 - 4);
    expect(right.dash?.y).toBe(VIEW_H - 42 - 4);
    const left = byKey(VIEW_W, 1, true, { dash: { x: 400, y: 400 } });
    expect(left.dash?.x).toBe(42 + 4);
  });

  it('ignores broken saved offsets', () => {
    const b = byKey(VIEW_W, 1, false, { dash: { x: Number.NaN, y: Number.POSITIVE_INFINITY } });
    expect(b.dash?.x).toBe(VIEW_W - 84);
    expect(b.dash?.y).toBe(VIEW_H - 88);
  });

  it('collapses hidden slack and stays stable when the editor reopens', () => {
    const once = normalizeControlOffsets(VIEW_W, 1, false, { dash: { x: 400, y: 400 } });
    const twice = normalizeControlOffsets(VIEW_W, 1, false, once);
    expect(twice).toEqual(once);

    const shown = byKey(VIEW_W, 1, false, once);
    const reopened = byKey(VIEW_W, 1, false, twice);
    expect(reopened.dash?.x).toBe(shown.dash?.x);
    expect(reopened.dash?.y).toBe(shown.dash?.y);
  });

  it('keeps a normal saved offset unchanged across reopens', () => {
    const offsets = { dash: { x: -40, y: -20 } };
    const once = normalizeControlOffsets(VIEW_W, 1, false, offsets);
    expect(once).toEqual(offsets);
    expect(normalizeControlOffsets(VIEW_W, 1, false, once)).toEqual(offsets);
  });

  it('normalizes mirrored offsets without doubling them', () => {
    const offsets = { dash: { x: 20, y: 0 } };
    const once = normalizeControlOffsets(VIEW_W, 1, true, offsets);
    expect(once).toEqual(offsets);
    expect(normalizeControlOffsets(VIEW_W, 1, true, once)).toEqual(offsets);
  });

  it('clamps the scale to the supported range', () => {
    expect(controlScale(0.1)).toBe(MIN_CONTROL_SCALE);
    expect(controlScale(9)).toBe(MAX_CONTROL_SCALE);
    expect(controlScale(Number.NaN)).toBe(1);
    expect(stickRadius(1.18)).toBeCloseTo(58 * 1.18, 4);
  });
});
