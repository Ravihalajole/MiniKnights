import { describe, expect, it } from 'vitest';
import { VIEW_H, VIEW_W } from '@shared';
import {
  MAX_CONTROL_SCALE,
  MIN_CONTROL_SCALE,
  buildControlLayout,
  controlScale,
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
  it('anchors the default pad to the bottom-right edge', () => {
    const b = byKey(VIEW_W);
    expect(b.fire?.x).toBe(VIEW_W - 84);
    expect(b.fire?.y).toBe(VIEW_H - 88);
    expect(b.fire?.r).toBe(46);
    expect(b.dash?.x).toBe(VIEW_W - 190);
    expect(b.swap?.x).toBe(VIEW_W - 88);
    expect(b.use?.x).toBe(VIEW_W - 186);
  });

  it('keeps the same edge padding on a wide phone', () => {
    const wide = 1280;
    const inset = (wide - VIEW_W) / 2;
    const b = byKey(wide - inset);
    expect(wide - inset - (b.fire?.x ?? 0)).toBeCloseTo(84, 4);
    expect((b.dash?.x ?? 0) + inset).toBeGreaterThan(0);
  });

  it('mirrors the cluster for left-handed play', () => {
    const b = byKey(VIEW_W, 1, true);
    expect(b.fire?.x).toBe(84);
    expect(b.dash?.x).toBe(190);
    expect(b.swap?.x).toBe(88);
    expect(b.use?.x).toBe(186);
  });

  it('keeps left-handed edge padding on wide screens', () => {
    const wide = 1280;
    const inset = (wide - VIEW_W) / 2;
    const b = byKey(wide - inset, 1, true);
    expect((b.fire?.x ?? 0) - -inset).toBeCloseTo(84, 4);
  });

  it('scales radii and spacing together', () => {
    const normal = byKey(VIEW_W, 1);
    const large = byKey(VIEW_W, 1.18);
    expect(large.fire?.r).toBeCloseTo(46 * 1.18, 4);
    expect((normal.fire?.x ?? 0) - (normal.dash?.x ?? 0)).toBeCloseTo(106, 4);
    expect((large.fire?.x ?? 0) - (large.dash?.x ?? 0)).toBeCloseTo(106 * 1.18, 4);
  });

  it('nudges individual buttons from their default slot', () => {
    const b = byKey(VIEW_W, 1, false, { fire: { x: -40, y: -20 } });
    expect(b.fire?.x).toBe(VIEW_W - 84 - 40);
    expect(b.fire?.y).toBe(VIEW_H - 88 - 20);
  });

  it('mirrors the custom offset with the cluster', () => {
    const b = byKey(VIEW_W, 1, true, { fire: { x: -40, y: 0 } });
    expect(b.fire?.x).toBe(84 + 40);
  });

  it('clamps dragged buttons fully on screen', () => {
    const right = byKey(VIEW_W, 1, false, { fire: { x: 400, y: 400 } });
    expect(right.fire?.x).toBe(VIEW_W - 46 - 4);
    expect(right.fire?.y).toBe(VIEW_H - 46 - 4);
    const left = byKey(VIEW_W, 1, true, { fire: { x: 400, y: 400 } });
    expect(left.fire?.x).toBe(46 + 4);
  });

  it('ignores broken saved offsets', () => {
    const b = byKey(VIEW_W, 1, false, { fire: { x: Number.NaN, y: Number.POSITIVE_INFINITY } });
    expect(b.fire?.x).toBe(VIEW_W - 84);
    expect(b.fire?.y).toBe(VIEW_H - 88);
  });

  it('clamps the scale to the supported range', () => {
    expect(controlScale(0.1)).toBe(MIN_CONTROL_SCALE);
    expect(controlScale(9)).toBe(MAX_CONTROL_SCALE);
    expect(controlScale(Number.NaN)).toBe(1);
    expect(stickRadius(1.18)).toBeCloseTo(58 * 1.18, 4);
  });
});
