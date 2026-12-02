/**
 * Right-side aim/fire pad (Mini Militia style).
 *
 * Touching the empty right side drops a floating pad at the thumb. Inside the
 * dead zone nothing happens. Past it the pad sets the facing and pushes the
 * camera look-ahead. Once the thumb leaves the drawn ring the weapon starts
 * firing automatically; pulling it back inside the ring stops firing without
 * dropping the aim. Releasing keeps the last facing, so the next tap auto-aims
 * from it.
 */

export const AIM_DEADZONE = 22;
/**
 * Default drag distance from the pad centre where automatic fire starts.
 * The player can change this in CONTROLS; the old 46 px ring was too tight on
 * a phone, so the default is 1.3× that (≈60 px).
 */
export const AUTO_FIRE_RANGE = 60;
/** Bounds for the adjustable fire ring, in design pixels. */
export const MIN_FIRE_RANGE = 36;
export const MAX_FIRE_RANGE = 100;
/** Drag distance at which the camera look-ahead reaches its maximum. */
export const AIM_LOOK_FULL_PX = 140;

export interface TouchAimState {
  firing: boolean;
  aimActive: boolean;
  aimAngle: number;
  /** 0 = normal look-ahead, 1 = fully pushed toward the drag direction. */
  aimLook: number;
  /** The pad thumb is outside the dead zone (manual aim is in charge). */
  aimPadActive: boolean;
}

export function createTouchAim(): TouchAimState {
  return {
    firing: false,
    aimActive: false,
    aimAngle: 0,
    aimLook: 0,
    aimPadActive: false,
  };
}

export function resetTouchAim(state: TouchAimState): void {
  state.firing = false;
  state.aimActive = false;
  state.aimAngle = 0;
  state.aimLook = 0;
  state.aimPadActive = false;
}

/** Map a drag distance to the extra camera look-ahead, clamped to 0..1. */
export function aimLookStrength(dx: number, dy: number): number {
  const d = Math.hypot(dx, dy);
  if (d <= AIM_DEADZONE) return 0;
  return Math.min(1, (d - AIM_DEADZONE) / (AIM_LOOK_FULL_PX - AIM_DEADZONE));
}

/** Pad pressed: show the ring, but never aim or fire until the thumb moves. */
export function aimPadPress(state: TouchAimState): void {
  state.aimPadActive = false;
  state.aimActive = false;
  state.aimLook = 0;
  state.firing = false;
}

/**
 * Pad dragged. Past the dead zone the drag sets the facing; past `fireRange`
 * the weapon fires until the thumb comes back inside the ring.
 */
export function aimPadDrag(
  state: TouchAimState,
  dx: number,
  dy: number,
  fireRange: number = AUTO_FIRE_RANGE,
): boolean {
  const d = Math.hypot(dx, dy);
  if (d < AIM_DEADZONE) {
    state.aimPadActive = false;
    state.aimActive = false;
    state.aimLook = 0;
    state.firing = false;
    return false;
  }
  state.aimPadActive = true;
  state.aimActive = true;
  state.aimAngle = Math.atan2(dy, dx);
  state.aimLook = aimLookStrength(dx, dy);
  state.firing = d >= fireRange;
  return true;
}

/** Pad released: stop firing and aiming, keep the angle as the auto-aim base. */
export function aimPadRelease(state: TouchAimState): void {
  state.aimPadActive = false;
  state.aimActive = false;
  state.aimLook = 0;
  state.firing = false;
}
