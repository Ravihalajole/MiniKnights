import { describe, expect, it } from 'vitest';
import { AIM_ASSIST_ANGLE, assistAim } from '@shared';

function at(angle: number, distance = 100): { x: number; y: number } {
  return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance };
}

describe('manual aim assist', () => {
  it('snaps a target inside the 5° cone onto the aim line', () => {
    const targetAngle = (4 * Math.PI) / 180;
    const aim = assistAim(0, 0, 0, [at(targetAngle)], AIM_ASSIST_ANGLE);
    expect(aim).toBeCloseTo(targetAngle, 6);
  });

  it('leaves the aim untouched when the target is outside the cone', () => {
    const targetAngle = (6 * Math.PI) / 180;
    const aim = assistAim(0, 0, 0, [at(targetAngle)], AIM_ASSIST_ANGLE);
    expect(aim).toBe(0);
  });

  it('picks the target closest to the current aim', () => {
    const near = (1 * Math.PI) / 180;
    const far = (4 * Math.PI) / 180;
    const aim = assistAim(0, 0, 0, [at(far), at(near)], AIM_ASSIST_ANGLE);
    expect(aim).toBeCloseTo(near, 6);
  });

  it('ignores targets beyond the assist range', () => {
    const targetAngle = (2 * Math.PI) / 180;
    const aim = assistAim(0, 0, 0, [at(targetAngle, 600)], AIM_ASSIST_ANGLE, 420);
    expect(aim).toBe(0);
  });

  it('handles the wrap around ±π', () => {
    const aimAngle = Math.PI - 0.01;
    const targetAngle = -Math.PI + 0.005;
    const aim = assistAim(aimAngle, 0, 0, [at(targetAngle)], AIM_ASSIST_ANGLE);
    expect(aim).toBeCloseTo(targetAngle, 6);
  });

  it('returns the aim unchanged with no targets', () => {
    expect(assistAim(1.23, 0, 0, [], AIM_ASSIST_ANGLE)).toBe(1.23);
  });
});
