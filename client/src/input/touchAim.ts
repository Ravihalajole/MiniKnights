/**
 * Aim-first touch fire button.
 *
 * Pressing FIRE no longer shoots immediately. Dragging past `AIM_DEADZONE`
 * aims first and only then starts firing, so the first bullet always follows
 * the thumb. A tap (press + release without dragging) fires one shot at the
 * current aim, and holding still fires after `HOLD_FIRE_MS` for auto weapons.
 *
 * The last dragged angle is latched for `AIM_HOLD_MS` after release so a
 * player can line up a shot, let go, then tap FIRE without the server's
 * auto-aim snapping the shot somewhere else.
 */

export const AIM_DEADZONE = 22;
export const AIM_HOLD_MS = 900;
export const HOLD_FIRE_MS = 180;

export interface TouchAimState {
  firing: boolean;
  firePressed: boolean;
  aimActive: boolean;
  aimAngle: number;
  aimDragging: boolean;
  aimHoldUntil: number;
  aimPressedAt: number;
}

export function createTouchAim(): TouchAimState {
  return {
    firing: false,
    firePressed: false,
    aimActive: false,
    aimAngle: 0,
    aimDragging: false,
    aimHoldUntil: 0,
    aimPressedAt: -1,
  };
}

export function resetTouchAim(state: TouchAimState): void {
  state.firing = false;
  state.firePressed = false;
  state.aimActive = false;
  state.aimAngle = 0;
  state.aimDragging = false;
  state.aimHoldUntil = 0;
  state.aimPressedAt = -1;
}

/** FIRE pressed: remember the time, but never shoot before the thumb moves. */
export function aimPress(state: TouchAimState, now: number): void {
  state.firing = false;
  state.firePressed = false;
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
  state.aimHoldUntil = 0;
  state.aimPressedAt = now;
  return true;
}

/** FIRE released: stop shooting, latch a dragged aim, or queue a single tap shot. */
export function aimRelease(state: TouchAimState, now: number): void {
  state.aimPressedAt = -1;
  const dragged = state.aimDragging;
  const wasFiring = state.firing;
  state.aimDragging = false;
  state.firing = false;
  if (dragged) {
    state.aimActive = true;
    state.aimHoldUntil = now + AIM_HOLD_MS;
    return;
  }
  if (!wasFiring) state.firePressed = true;
  if (state.aimHoldUntil > 0 && now >= state.aimHoldUntil) {
    state.aimActive = false;
    state.aimHoldUntil = 0;
  }
}

/** Per-frame maintenance: hold-to-fire and expiring the latched aim. */
export function aimTick(state: TouchAimState, now: number): void {
  if (!state.firing && state.aimActive && state.aimHoldUntil > 0 && now >= state.aimHoldUntil) {
    state.aimActive = false;
    state.aimHoldUntil = 0;
  }
  if (state.aimPressedAt >= 0 && !state.aimDragging && !state.firing) {
    if (now - state.aimPressedAt >= HOLD_FIRE_MS) {
      state.firing = true;
      state.firePressed = true;
    }
  }
}
