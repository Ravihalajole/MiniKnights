import { describe, expect, it } from 'vitest';
import {
  AIM_DEADZONE,
  AIM_LOOK_FULL_PX,
  HOLD_FIRE_MS,
  aimDrag,
  aimLookStrength,
  aimPadDrag,
  aimPadPress,
  aimPadRelease,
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

  it('pushes the camera look further as the FIRE drag gets longer', () => {
    const s = createTouchAim();
    aimPress(s, 0);
    aimDrag(s, AIM_DEADZONE, 0, 10);
    const short = s.aimLook;
    aimDrag(s, AIM_LOOK_FULL_PX, 0, 20);
    expect(s.aimLook).toBeGreaterThan(short);
    expect(s.aimLook).toBeCloseTo(1);
  });
});

describe('right-side aim pad', () => {
  it('never fires while aiming with the pad', () => {
    const s = createTouchAim();
    aimPadPress(s);
    expect(aimPadDrag(s, 60, 0)).toBe(true);
    expect(s.aimActive).toBe(true);
    expect(s.aimAngle).toBeCloseTo(0);
    expect(s.aimLook).toBeGreaterThan(0);
    expect(s.firing).toBe(false);
    expect(s.firePressed).toBe(false);
  });

  it('ignores pad drags inside the dead zone', () => {
    const s = createTouchAim();
    aimPadPress(s);
    expect(aimPadDrag(s, AIM_DEADZONE - 1, 0)).toBe(false);
    expect(s.aimActive).toBe(false);
    expect(s.aimLook).toBe(0);
  });

  it('keeps the last pad angle for auto-aim after release', () => {
    const s = createTouchAim();
    aimPadPress(s);
    aimPadDrag(s, 0, -AIM_LOOK_FULL_PX);
    expect(s.aimAngle).toBeCloseTo(-Math.PI / 2);
    aimPadRelease(s);
    expect(s.aimActive).toBe(false);
    expect(s.aimLook).toBe(0);
    expect(s.aimAngle).toBeCloseTo(-Math.PI / 2);
  });

  it('keeps manual aim if FIRE is still being dragged', () => {
    const s = createTouchAim();
    aimPress(s, 0);
    aimDrag(s, AIM_DEADZONE, 0, 10);
    aimPadPress(s);
    aimPadDrag(s, 0, 60);
    aimPadRelease(s);
    expect(s.aimDragging).toBe(true);
    expect(s.aimActive).toBe(true);
  });

  it('lets a FIRE tap shoot at the pad angle while the pad is held', () => {
    const s = createTouchAim();
    aimPadPress(s);
    aimPadDrag(s, 0, -60);
    const padAim = s.aimAngle;
    aimPress(s, 100);
    expect(s.aimActive).toBe(true);
    expect(s.aimAngle).toBe(padAim);
    aimRelease(s);
    expect(s.firePressed).toBe(true);
    expect(s.aimActive).toBe(true);
    expect(s.aimAngle).toBe(padAim);
  });

  it('maps drag distance to a clamped look strength', () => {
    expect(aimLookStrength(AIM_DEADZONE, 0)).toBe(0);
    expect(aimLookStrength(AIM_LOOK_FULL_PX, 0)).toBeCloseTo(1);
    expect(aimLookStrength(AIM_LOOK_FULL_PX * 4, 0)).toBe(1);
    expect(aimLookStrength(60, 0)).toBeGreaterThan(0);
    expect(aimLookStrength(60, 0)).toBeLessThan(1);
  });
});

describe('aim selection', () => {
  it('lets a touch drag override the desktop pointer', () => {
    expect(chooseAim(true, 1.2, 0.8, true, -0.4)).toEqual({
      angle: 1.2,
      active: true,
      look: 0.8,
    });
  });

  it('uses the desktop pointer when no touch drag is active', () => {
    expect(chooseAim(false, 1.2, 0.8, true, -0.4)).toEqual({
      angle: -0.4,
      active: true,
      look: 0,
    });
  });

  it('keeps the last touch angle and leaves auto-aim enabled when idle', () => {
    expect(chooseAim(false, 1.2, 0.8, false, 0)).toEqual({
      angle: 1.2,
      active: false,
      look: 0,
    });
  });
});
