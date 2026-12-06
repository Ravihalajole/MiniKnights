/**
 * Right-side aim/fire pad (Mini Militia style).
 *
 * Touching the empty right side drops a floating pad at the thumb. Inside the
 * dead zone nothing happens. Past it the pad sets the facing. Once the thumb
 * leaves the drawn ring the weapon starts firing automatically; pulling it back
 * inside the ring stops firing without dropping the aim. Releasing keeps the last facing, so the next drag starts
 * from the heading the player already had.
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
export interface TouchAimState {
  firing: boolean;
  aimActive: boolean;
  aimAngle: number;
  /** The pad thumb is outside the dead zone (manual aim is in charge). */
  aimPadActive: boolean;
}

export function createTouchAim(): TouchAimState {
  return {
    firing: false,
    aimActive: false,
    aimAngle: 0,
    aimPadActive: false,
  };
}

export function resetTouchAim(state: TouchAimState): void {
  state.firing = false;
  state.aimActive = false;
  state.aimAngle = 0;
  state.aimPadActive = false;
}

/** Pad pressed: show the ring, but never aim or fire until the thumb moves. */
export function aimPadPress(state: TouchAimState): void {
  state.aimPadActive = false;
  state.aimActive = false;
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
    state.firing = false;
    return false;
  }
  state.aimPadActive = true;
  state.aimActive = true;
  state.aimAngle = Math.atan2(dy, dx);
  state.firing = d >= fireRange;
  return true;
}

/** Pad released: stop firing and aiming, keep the angle as the resting facing. */
export function aimPadRelease(state: TouchAimState): void {
  state.aimPadActive = false;
  state.aimActive = false;
  state.firing = false;
}
