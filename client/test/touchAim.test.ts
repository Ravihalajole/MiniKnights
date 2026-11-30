import { describe, expect, it } from 'vitest';
import {
  AIM_DEADZONE,
  HOLD_FIRE_MS,
  aimDrag,
  aimPress,
  aimRelease,
  aimTick,
  chooseAim,
  createTouchAim,
} from '../src/input/touchAim';

describe('touch aim-first fire', () => {
  it('does not shoot when FIRE is first pressed', () => {
    const s = createTouchAim();
    aimPress(s, 1000);
    expect(s.firing).toBe(false);
    expect(s.firePressed).toBe(false);
    expect(s.aimActive).toBe(false);
  });

  it('ignores drags inside the dead zone', () => {
    const s = createTouchAim();
    aimPress(s, 0);
    expect(aimDrag(s, AIM_DEADZONE - 1, 0, 10)).toBe(false);
    expect(s.firing).toBe(false);
    expect(s.aimActive).toBe(false);
    expect(s.aimAngle).toBe(0);
  });

  it('aims before firing once the drag leaves the dead zone', () => {
    const s = createTouchAim();
    aimPress(s, 0);
    expect(aimDrag(s, AIM_DEADZONE, 0, 16)).toBe(true);
    expect(s.aimActive).toBe(true);
    expect(s.aimAngle).toBeCloseTo(0);
    expect(s.firing).toBe(true);
    expect(s.firePressed).toBe(true);

    s.firePressed = false;
    expect(aimDrag(s, 0, AIM_DEADZONE, 32)).toBe(true);
    expect(s.aimAngle).toBeCloseTo(Math.PI / 2);
    expect(s.firePressed).toBe(false);
  });

  it('stops firing on release but keeps the last angle as the auto-aim base', () => {
    const s = createTouchAim();
    aimPress(s, 0);
    aimDrag(s, 30, 0, 10);
    aimRelease(s);
    expect(s.firing).toBe(false);
    expect(s.aimActive).toBe(false);
    expect(s.aimAngle).toBeCloseTo(0);
  });

  it('fires a single tap shot and leaves auto-aim in charge', () => {
    const s = createTouchAim();
    aimPress(s, 0);
    aimDrag(s, 0, -30, 10);
    aimRelease(s);
    const lastAim = s.aimAngle;
    expect(s.aimActive).toBe(false);

    aimPress(s, 100);
    expect(s.firing).toBe(false);
    aimRelease(s);
    expect(s.firePressed).toBe(true);
    expect(s.firing).toBe(false);
    expect(s.aimActive).toBe(false);
    expect(s.aimAngle).toBe(lastAim);
  });

  it('treats a press without a drag as one shot, not a held burst', () => {
    const s = createTouchAim();
    aimPress(s, 0);
    aimDrag(s, 5, 5, 10);
    aimRelease(s);
    expect(s.firePressed).toBe(true);
    expect(s.firing).toBe(false);
    expect(s.aimActive).toBe(false);
  });

  it('holds to fire after a short delay when the thumb stays still', () => {
    const s = createTouchAim();
    aimPress(s, 0);
    aimTick(s, HOLD_FIRE_MS - 1);
    expect(s.firing).toBe(false);
    aimTick(s, HOLD_FIRE_MS);
    expect(s.firing).toBe(true);
    expect(s.firePressed).toBe(true);
  });

  it('does not queue a second shot when a held shot is released', () => {
    const s = createTouchAim();
    aimPress(s, 0);
    aimTick(s, HOLD_FIRE_MS);
    expect(s.firing).toBe(true);
    s.firePressed = false;
    aimRelease(s);
    expect(s.firing).toBe(false);
    expect(s.firePressed).toBe(false);
  });
});

describe('aim selection', () => {
  it('lets a touch drag override the desktop pointer', () => {
    expect(chooseAim(true, 1.2, true, -0.4)).toEqual({ angle: 1.2, active: true });
  });

  it('uses the desktop pointer when no touch drag is active', () => {
    expect(chooseAim(false, 1.2, true, -0.4)).toEqual({ angle: -0.4, active: true });
  });

  it('keeps the last touch angle and leaves auto-aim enabled when idle', () => {
    expect(chooseAim(false, 1.2, false, 0)).toEqual({ angle: 1.2, active: false });
  });
});
