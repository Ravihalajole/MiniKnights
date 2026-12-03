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
  });

  it('coerces handedness and haptics flags to booleans', () => {
    expect(sanitizeSettings({ leftHanded: true }).leftHanded).toBe(true);
    expect(sanitizeSettings({ leftHanded: 0 as unknown as boolean }).leftHanded).toBe(false);
    expect(sanitizeSettings({}).haptics).toBe(true);
    expect(sanitizeSettings({ haptics: 0 as unknown as boolean }).haptics).toBe(false);
  });

  it('clamps the fire radius and defaults it to the roomier ring', () => {
    expect(sanitizeSettings({}).fireRadius).toBe(60);
    expect(sanitizeSettings({ fireRadius: 1 }).fireRadius).toBe(36);
    expect(sanitizeSettings({ fireRadius: 999 }).fireRadius).toBe(100);
    expect(sanitizeSettings({ fireRadius: 72 }).fireRadius).toBe(72);
  });

  it('coerces the aim-assist toggle to a boolean and defaults it on', () => {
    expect(sanitizeSettings({}).aimAssist).toBe(true);
    expect(sanitizeSettings({ aimAssist: false }).aimAssist).toBe(false);
    expect(sanitizeSettings({ aimAssist: 0 as unknown as boolean }).aimAssist).toBe(false);
  });

  it('keeps the hidden developer flags off by default', () => {
    expect(sanitizeSettings({}).devRevealed).toBe(false);
    expect(sanitizeSettings({}).devUnlock).toBe(false);
    expect(sanitizeSettings({ devRevealed: true }).devRevealed).toBe(true);
    expect(sanitizeSettings({ devUnlock: 0 as unknown as boolean }).devUnlock).toBe(false);
  });

  it('sanitises per-button offsets', () => {
    const kept = sanitizeSettings({ controlOffsets: { dash: { x: 12, y: -8 } } });
    expect(kept.controlOffsets).toEqual({ dash: { x: 12, y: -8 } });

    const clamped = sanitizeSettings({ controlOffsets: { dash: { x: 999, y: -999 } } });
    expect(clamped.controlOffsets.dash).toEqual({ x: 320, y: -320 });

    const dropped = sanitizeSettings({
      controlOffsets: { dash: { x: Number.NaN, y: 4 } },
    } as unknown as Partial<Settings>);
    expect(dropped.controlOffsets).toEqual({});

    const zeros = sanitizeSettings({
      controlOffsets: { dash: { x: 0, y: 0 }, swap: { x: 4, y: 0 } },
    });
    expect(zeros.controlOffsets).toEqual({ swap: { x: 4, y: 0 } });
  });

  it('drops the retired fire-button offset', () => {
    const legacy = sanitizeSettings({
      controlOffsets: { fire: { x: 12, y: -8 }, use: { x: 4, y: 4 } },
    } as unknown as Partial<Settings>);
    expect(legacy.controlOffsets).toEqual({ use: { x: 4, y: 4 } });
  });
});
