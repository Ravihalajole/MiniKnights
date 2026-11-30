/**
 * Aim-first touch fire button.
 *
 * Pressing FIRE no longer shoots immediately. Dragging past `AIM_DEADZONE`
 * aims first and only then starts firing, so the first bullet always follows
 * the thumb. A tap (press + release without dragging) fires one shot, and
 * holding still fires after `HOLD_FIRE_MS` for automatic weapons.
 *
 * Tapping or holding without dragging does not set an explicit aim, so the
 * scene/server auto-aims at the nearest target in its cone. Dragging overrides
 * auto-aim while the thumb is down; on release the last dragged angle stays as
 * the fallback facing, so the next tap auto-aims from where you were looking.
 */

export const AIM_DEADZONE = 22;
export const HOLD_FIRE_MS = 180;

export interface TouchAimState {
  firing: boolean;
  firePressed: boolean;
  aimActive: boolean;
  aimAngle: number;
  aimDragging: boolean;
  aimPressedAt: number;
}

export function createTouchAim(): TouchAimState {
  return {
    firing: false,
    firePressed: false,
    aimActive: false,
    aimAngle: 0,
    aimDragging: false,
    aimPressedAt: -1,
  };
}

export function resetTouchAim(state: TouchAimState): void {
  state.firing = false;
  state.firePressed = false;
  state.aimActive = false;
  state.aimAngle = 0;
  state.aimDragging = false;
  state.aimPressedAt = -1;
}

export interface AimChoice {
  angle: number;
  active: boolean;
}

/**
 * Pick the frame's aim. A touch drag wins, then the desktop pointer. When
 * neither is active the last touch angle is returned with `active: false`, so
 * the scene/server can auto-aim from the last manual facing instead of from
 * wherever the FIRE button happened to be tapped.
 */
export function chooseAim(
  touchActive: boolean,
  touchAngle: number,
  pointerActive: boolean,
  pointerAngle: number,
): AimChoice {
  if (touchActive) return { angle: touchAngle, active: true };
  if (pointerActive) return { angle: pointerAngle, active: true };
  return { angle: touchAngle, active: false };
}

/** FIRE pressed: remember the time, but never shoot before the thumb moves. */
export function aimPress(state: TouchAimState, now: number): void {
  state.firing = false;
  state.firePressed = false;
  state.aimActive = false;
  state.aimDragging = false;
  state.aimPressedAt = now;
}

/**
 * FIRE dragged. Returns true once the drag leaves the dead zone, which is the
 * first moment the player is actually aiming and may fire.
 */
export function aimDrag(
  state: TouchAimState,
  dx: number,
  dy: number,
  now: number,
): boolean {
  if (Math.hypot(dx, dy) < AIM_DEADZONE) return false;
  const first = !state.aimDragging;
  state.aimDragging = true;
  state.aimActive = true;
  state.aimAngle = Math.atan2(dy, dx);
  state.firing = true;
  if (first) state.firePressed = true;
  state.aimPressedAt = now;
  return true;
}

/** FIRE released: stop shooting, drop manual aim, keep the angle as the fallback. */
export function aimRelease(state: TouchAimState): void {
  state.aimPressedAt = -1;
  const dragged = state.aimDragging;
  const wasFiring = state.firing;
  state.aimDragging = false;
  state.firing = false;
  state.aimActive = false;
  if (!dragged && !wasFiring) state.firePressed = true;
}

/** Per-frame maintenance: hold-to-fire after a short still press. */
export function aimTick(state: TouchAimState, now: number): void {
  if (state.aimPressedAt >= 0 && !state.aimDragging && !state.firing) {
    if (now - state.aimPressedAt >= HOLD_FIRE_MS) {
      state.firing = true;
      state.firePressed = true;
    }
  }
}
