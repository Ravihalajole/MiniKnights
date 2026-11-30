import { describe, expect, it } from 'vitest';
import { sanitizeSettings } from '../src/settings';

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

  it('coerces handedness and aim-pad flags to booleans', () => {
    expect(sanitizeSettings({ leftHanded: true }).leftHanded).toBe(true);
    expect(sanitizeSettings({ leftHanded: 0 as unknown as boolean }).leftHanded).toBe(false);
    expect(sanitizeSettings({ aimPad: 0 as unknown as boolean }).aimPad).toBe(false);
  });
});
