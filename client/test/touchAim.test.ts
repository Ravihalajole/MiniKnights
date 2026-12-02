import { describe, expect, it } from 'vitest';
import {
  AIM_DEADZONE,
  AIM_LOOK_FULL_PX,
  AUTO_FIRE_RANGE,
  aimLookStrength,
  aimPadDrag,
  aimPadPress,
  aimPadRelease,
  createTouchAim,
  resetTouchAim,
} from '../src/input/touchAim';

describe('right-side aim and fire pad', () => {
  it('uses a roomier default fire ring (1.3× the old 46 px)', () => {
    expect(AUTO_FIRE_RANGE).toBeGreaterThanOrEqual(46 * 1.3);
  });

  it('shows the pad without aiming or firing on press', () => {
    const s = createTouchAim();
    aimPadPress(s);
    expect(s.firing).toBe(false);
    expect(s.aimActive).toBe(false);
    expect(s.aimPadActive).toBe(false);
  });

  it('ignores drags inside the dead zone', () => {
    const s = createTouchAim();
    aimPadPress(s);
    expect(aimPadDrag(s, AIM_DEADZONE - 1, 0)).toBe(false);
    expect(s.aimActive).toBe(false);
    expect(s.aimPadActive).toBe(false);
    expect(s.firing).toBe(false);
    expect(s.aimLook).toBe(0);
  });

  it('aims but does not fire between the dead zone and the ring', () => {
    const s = createTouchAim();
    aimPadPress(s);
    expect(aimPadDrag(s, AIM_DEADZONE + 1, 0)).toBe(true);
    expect(s.aimActive).toBe(true);
    expect(s.aimPadActive).toBe(true);
    expect(s.aimAngle).toBeCloseTo(0);
    expect(s.aimLook).toBeGreaterThan(0);
    expect(s.firing).toBe(false);
  });

  it('starts automatic fire once the thumb leaves the ring', () => {
    const s = createTouchAim();
    aimPadPress(s);
    aimPadDrag(s, AUTO_FIRE_RANGE - 1, 0);
    expect(s.firing).toBe(false);
    aimPadDrag(s, AUTO_FIRE_RANGE, 0);
    expect(s.firing).toBe(true);
    expect(s.aimActive).toBe(true);
    expect(s.aimAngle).toBeCloseTo(0);
  });

  it('keeps firing while the thumb stays outside the ring', () => {
    const s = createTouchAim();
    aimPadPress(s);
    aimPadDrag(s, 0, AUTO_FIRE_RANGE + 10);
    expect(s.firing).toBe(true);
    aimPadDrag(s, 0, AUTO_FIRE_RANGE + 40);
    expect(s.firing).toBe(true);
    expect(s.aimAngle).toBeCloseTo(Math.PI / 2);
  });

  it('stops firing when the thumb comes back inside the ring but keeps aiming', () => {
    const s = createTouchAim();
    aimPadPress(s);
    aimPadDrag(s, AUTO_FIRE_RANGE + 20, 0);
    expect(s.firing).toBe(true);
    aimPadDrag(s, AIM_DEADZONE + 2, 0);
    expect(s.firing).toBe(false);
    expect(s.aimActive).toBe(true);
    expect(s.aimPadActive).toBe(true);
  });

  it('drops manual aim when the thumb returns to the dead zone', () => {
    const s = createTouchAim();
    aimPadPress(s);
    aimPadDrag(s, 0, -AUTO_FIRE_RANGE);
    expect(s.firing).toBe(true);
    aimPadDrag(s, 4, -4);
    expect(s.firing).toBe(false);
    expect(s.aimActive).toBe(false);
    expect(s.aimPadActive).toBe(false);
    expect(s.aimLook).toBe(0);
  });

  it('stops firing on release and keeps the last angle as the auto-aim base', () => {
    const s = createTouchAim();
    aimPadPress(s);
    aimPadDrag(s, 0, -AUTO_FIRE_RANGE);
    aimPadRelease(s);
    expect(s.firing).toBe(false);
    expect(s.aimActive).toBe(false);
    expect(s.aimPadActive).toBe(false);
    expect(s.aimLook).toBe(0);
    expect(s.aimAngle).toBeCloseTo(-Math.PI / 2);
  });

  it('never fires from a tap without a drag', () => {
    const s = createTouchAim();
    aimPadPress(s);
    aimPadRelease(s);
    expect(s.firing).toBe(false);
    expect(s.aimActive).toBe(false);
  });

  it('accepts a scaled fire range', () => {
    const s = createTouchAim();
    aimPadPress(s);
    aimPadDrag(s, 60, 0, 80);
    expect(s.firing).toBe(false);
    aimPadDrag(s, 80, 0, 80);
    expect(s.firing).toBe(true);
  });

  it('resets every field', () => {
    const s = createTouchAim();
    aimPadPress(s);
    aimPadDrag(s, 0, AUTO_FIRE_RANGE);
    resetTouchAim(s);
    expect(s).toEqual({
      firing: false,
      aimActive: false,
      aimAngle: 0,
      aimLook: 0,
      aimPadActive: false,
    });
  });

  it('maps drag distance to a clamped look strength', () => {
    expect(aimLookStrength(AIM_DEADZONE, 0)).toBe(0);
    expect(aimLookStrength(AIM_LOOK_FULL_PX, 0)).toBeCloseTo(1);
    expect(aimLookStrength(AIM_LOOK_FULL_PX * 4, 0)).toBe(1);
    expect(aimLookStrength(60, 0)).toBeGreaterThan(0);
    expect(aimLookStrength(60, 0)).toBeLessThan(1);
  });
});
