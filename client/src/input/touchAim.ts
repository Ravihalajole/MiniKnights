/**
 * Touch aim state shared by the FIRE button and the right-side aim pad.
 *
 * FIRE is aim-first: pressing never shoots. Dragging past `AIM_DEADZONE` aims
 * first and only then starts firing, so the first bullet follows the thumb. A
 * tap fires one shot and a still hold fires after `HOLD_FIRE_MS`; both leave
 * manual aim off, so the scene/server auto-aims at the nearest target in its
 * cone from the last facing.
 *
 * The empty right side is an aim pad: dragging it sets the facing and pushes
 * the camera look-ahead toward the drag, without firing. Releasing keeps the
 * angle as the fallback facing so the next FIRE tap auto-aims from it.
 */

export const AIM_DEADZONE = 22;
export const HOLD_FIRE_MS = 180;
/** Drag distance at which the camera look-ahead reaches its maximum. */
export const AIM_LOOK_FULL_PX = 140;

export interface TouchAimState {
  firing: boolean;
  firePressed: boolean;
  aimActive: boolean;
  aimAngle: number;
  /** 0 = normal look-ahead, 1 = fully pushed toward the drag direction. */
  aimLook: number;
  /** FIRE is being dragged (manual aim + trigger). */
  aimDragging: boolean;
  /** The right-side aim pad is being dragged (manual aim, no trigger). */
  aimPadActive: boolean;
  aimPressedAt: number;
}

export function createTouchAim(): TouchAimState {
  return {
    firing: false,
    firePressed: false,
    aimActive: false,
    aimAngle: 0,
    aimLook: 0,
    aimDragging: false,
    aimPadActive: false,
    aimPressedAt: -1,
  };
}

export function resetTouchAim(state: TouchAimState): void {
  state.firing = false;
  state.firePressed = false;
  state.aimActive = false;
  state.aimAngle = 0;
  state.aimLook = 0;
  state.aimDragging = false;
  state.aimPadActive = false;
  state.aimPressedAt = -1;
}

export interface AimChoice {
  angle: number;
  active: boolean;
  look: number;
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
  touchLook: number,
  pointerActive: boolean,
  pointerAngle: number,
): AimChoice {
  if (touchActive) return { angle: touchAngle, active: true, look: touchLook };
  if (pointerActive) return { angle: pointerAngle, active: true, look: 0 };
  return { angle: touchAngle, active: false, look: 0 };
}

/** Map a drag distance to the extra camera look-ahead, clamped to 0..1. */
export function aimLookStrength(dx: number, dy: number): number {
  const d = Math.hypot(dx, dy);
  if (d <= AIM_DEADZONE) return 0;
  return Math.min(1, (d - AIM_DEADZONE) / (AIM_LOOK_FULL_PX - AIM_DEADZONE));
}

/** FIRE pressed: remember the time, but never shoot before the thumb moves. */
export function aimPress(state: TouchAimState, now: number): void {
  state.firing = false;
  state.firePressed = false;
  if (!state.aimPadActive) {
    state.aimActive = false;
    state.aimLook = 0;
  }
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
  state.aimLook = aimLookStrength(dx, dy);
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
  if (!state.aimPadActive) {
    state.aimActive = false;
    state.aimLook = 0;
  }
  if (!dragged && !wasFiring) state.firePressed = true;
}

/** Aim pad pressed on the empty right side: no trigger, no hold-to-fire. */
export function aimPadPress(state: TouchAimState): void {
  state.aimPadActive = false;
}

/** Aim pad dragged: sets the facing and camera look without firing. */
export function aimPadDrag(state: TouchAimState, dx: number, dy: number): boolean {
  if (Math.hypot(dx, dy) < AIM_DEADZONE) return false;
  state.aimPadActive = true;
  state.aimActive = true;
  state.aimAngle = Math.atan2(dy, dx);
  state.aimLook = aimLookStrength(dx, dy);
  return true;
}

/** Aim pad released: keep the angle, drop manual aim and the camera push. */
export function aimPadRelease(state: TouchAimState): void {
  state.aimPadActive = false;
  if (!state.aimDragging) {
    state.aimActive = false;
    state.aimLook = 0;
  }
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
