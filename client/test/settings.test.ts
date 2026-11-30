import { describe, expect, it } from 'vitest';
import { sanitizeSettings, type Settings } from '../src/settings';

describe('control settings sanitising', () => {
  it('clamps button size into the supported range', () => {
    expect(sanitizeSettings({ controlScale: 0.1 }).controlScale).toBe(0.75);
    expect(sanitizeSettings({ controlScale: 4 }).controlScale).toBe(1.3);
    expect(sanitizeSettings({ controlScale: Number.NaN }).controlScale).toBe(0.75);
    expect(sanitizeSettings({ controlScale: 1.18 }).controlScale).toBe(1.18);
  });

  it('clamps opacity and keeps defaults for missing fields', () => {
    expect(sanitizeSettings({ controlOpacity: 0 }).controlOpacity).toBe(0.35);
    expect(sanitizeSettings({ controlOpacity: 2 }).controlOpacity).toBe(1);
    expect(sanitizeSettings({}).controlOpacity).toBe(0.9);
    expect(sanitizeSettings({}).leftHanded).toBe(false);
    expect(sanitizeSettings({}).aimPad).toBe(true);
  });

  it('coerces handedness, aim-pad and haptics flags to booleans', () => {
    expect(sanitizeSettings({ leftHanded: true }).leftHanded).toBe(true);
    expect(sanitizeSettings({ leftHanded: 0 as unknown as boolean }).leftHanded).toBe(false);
    expect(sanitizeSettings({ aimPad: 0 as unknown as boolean }).aimPad).toBe(false);
    expect(sanitizeSettings({}).haptics).toBe(true);
    expect(sanitizeSettings({ haptics: 0 as unknown as boolean }).haptics).toBe(false);
  });

  it('sanitises per-button offsets', () => {
    const kept = sanitizeSettings({ controlOffsets: { fire: { x: 12, y: -8 } } });
    expect(kept.controlOffsets).toEqual({ fire: { x: 12, y: -8 } });

    const clamped = sanitizeSettings({ controlOffsets: { fire: { x: 999, y: -999 } } });
    expect(clamped.controlOffsets.fire).toEqual({ x: 320, y: -320 });

    const dropped = sanitizeSettings({
      controlOffsets: { fire: { x: Number.NaN, y: 4 } },
    } as unknown as Partial<Settings>);
    expect(dropped.controlOffsets).toEqual({});

    const zeros = sanitizeSettings({
      controlOffsets: { fire: { x: 0, y: 0 }, dash: { x: 4, y: 0 } },
    });
    expect(zeros.controlOffsets).toEqual({ dash: { x: 4, y: 0 } });
  });
});
