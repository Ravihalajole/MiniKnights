import {
  DASH_COOLDOWN,
  DASH_IFRAMES,
  DASH_SPEED,
  PLAYER_ACCEL,
  PLAYER_DASH_TIME,
  PLAYER_FRICTION,
} from '../constants';
import { moveCircle } from '../collision';
import { clampVec } from '../math';
import type { BodyState, MoveInput, MoveResult } from '../types';

/** How far sideways a blocked body looks for a one-tile opening. */
const GAP_PROBE = 24;
/** Largest sideways correction applied in a single tick. */
const GAP_NUDGE = 3;
/** Must be able to continue this far past the opening for it to count. */
const GAP_LOOKAHEAD = 8;

/**
 * A diagonal push into a wall slides along it, which used to carry a player
 * straight past a one-tile doorway: the body only fits while its centre is in
 * a 10 px window, so a 45° approach reached the wall already 15 px to the side.
 * When exactly one axis is blocked, look for a nearby opening and pull the body
 * toward it while keeping the forward push. The search is small and measured
 * from the body, so it only bites right at a real gap.
 */
function gapAssist(
  b: BodyState,
  stepX: number,
  stepY: number,
  blockedX: boolean,
  blockedY: boolean,
  canOccupy: (x: number, y: number) => boolean,
): { blockedX: boolean; blockedY: boolean } {
  if (!blockedX && !blockedY) return { blockedX, blockedY };
  // Try the axis the player is pushing hardest into first. Both axes can be
  // blocked when the body is wedged on the corner of a one-tile doorway; that
  // is the state that used to freeze until the thumbstick was released.
  // A blocked *minor* axis is just the wall stopping sideways drift, so leave
  // it alone instead of pulling the body off its forward line.
  const dominantVertical = Math.abs(stepY) >= Math.abs(stepX);
  const order: boolean[] = [];
  if (blockedY && (dominantVertical || blockedX)) order.push(true);
  if (blockedX && (!dominantVertical || blockedY)) order.push(false);

  for (const vertical of order) {
    const tangential = vertical ? stepX : stepY;
    const forward = vertical ? stepY : stepX;
    if (Math.abs(forward) < 0.01) continue;
    const travel = Math.sign(tangential);
    const ahead = Math.sign(forward) * GAP_LOOKAHEAD;

    for (let d = 1; d <= GAP_PROBE; d++) {
      for (const sign of travel >= 0 ? [1, -1] : [-1, 1]) {
        const cx = b.x + (vertical ? sign * d : 0);
        const cy = b.y + (vertical ? 0 : sign * d);
        if (!canOccupy(cx, cy)) continue;
        const open = vertical ? canOccupy(cx, cy + ahead) : canOccupy(cx + ahead, cy);
        if (!open) continue;

        // Cancel this tick's tangential slide, then step toward the opening.
        if (Math.abs(tangential) >= 0.01) {
          if (vertical && canOccupy(b.x - stepX, b.y)) b.x -= stepX;
          else if (!vertical && canOccupy(b.x, b.y - stepY)) b.y -= stepY;
        }
        const reach = Math.min(d + Math.ceil(Math.abs(tangential)), GAP_NUDGE);
        const shift = reach * sign;
        const nx = vertical ? b.x + shift : b.x;
        const ny = vertical ? b.y : b.y + shift;
        if (!canOccupy(nx, ny)) continue;
        b.x = nx;
        b.y = ny;
        if (vertical && canOccupy(b.x, b.y + stepY)) {
          b.y += stepY;
          return { blockedX, blockedY: false };
        }
        if (!vertical && canOccupy(b.x + stepX, b.y)) {
          b.x += stepX;
          return { blockedX: false, blockedY };
        }
        return { blockedX, blockedY };
      }
    }
  }
  return { blockedX, blockedY };
}

/**
 * Shared movement integrator used by the offline sandbox and (Phase 3) by both
 * client prediction and the authoritative server. Pure: collision is injected.
 */
export function stepBody(
  b: BodyState,
  input: MoveInput,
  dt: number,
  speed: number,
  canOccupy: (x: number, y: number) => boolean,
): MoveResult {
  const result: MoveResult = { dashStarted: false, blockedX: false, blockedY: false };

  b.dashCd = Math.max(0, b.dashCd - dt);
  b.iframe = Math.max(0, b.iframe - dt);

  const dir = clampVec(input.mx, input.my);
  const hasInput = Math.abs(dir.x) + Math.abs(dir.y) > 0.001;

  if (b.dashTime > 0 || (input.dash && b.dashCd <= 0)) {
    if (b.dashTime <= 0) {
      let dx = dir.x;
      let dy = dir.y;
      if (!hasInput) {
        const vlen = Math.hypot(b.vx, b.vy);
        if (vlen > 1) {
          dx = b.vx / vlen;
          dy = b.vy / vlen;
        } else {
          dx = b.dashDirX;
          dy = b.dashDirY;
        }
      }
      if (Math.abs(dx) + Math.abs(dy) < 0.001) {
        dx = 1;
        dy = 0;
      }
      const len = Math.hypot(dx, dy);
      b.dashDirX = dx / len;
      b.dashDirY = dy / len;
      b.dashTime = PLAYER_DASH_TIME;
      b.iframe = DASH_IFRAMES;
      b.dashCd = DASH_COOLDOWN;
      result.dashStarted = true;
    }

    // Consume only the dash time left, so the distance is exactly
    // DASH_SPEED * PLAYER_DASH_TIME regardless of the frame rate; finishing a
    // whole tick at full speed used to overshoot the timer by up to one tick.
    const moveTime = Math.min(dt, b.dashTime);
    const step = DASH_SPEED * moveTime;
    const moved = moveCircle(b, b.dashDirX * step, b.dashDirY * step, canOccupy);
    result.blockedX = moved.blockedX;
    result.blockedY = moved.blockedY;
    b.vx = b.dashDirX * DASH_SPEED;
    b.vy = b.dashDirY * DASH_SPEED;
    b.dashTime = Math.max(0, b.dashTime - dt);
    if (moved.blockedX && moved.blockedY) b.dashTime = 0;
    if (b.dashTime === 0) {
      b.vx = b.dashDirX * speed * 0.55;
      b.vy = b.dashDirY * speed * 0.55;
    }
    return result;
  }

  const targetX = dir.x * speed;
  const targetY = dir.y * speed;
  const rate = (hasInput ? PLAYER_ACCEL : PLAYER_FRICTION) * dt;

  if (b.vx < targetX) b.vx = Math.min(b.vx + rate, targetX);
  else b.vx = Math.max(b.vx - rate, targetX);
  if (b.vy < targetY) b.vy = Math.min(b.vy + rate, targetY);
  else b.vy = Math.max(b.vy - rate, targetY);

  if (hasInput) {
    b.dashDirX = dir.x;
    b.dashDirY = dir.y;
  }

  const stepX = b.vx * dt;
  const stepY = b.vy * dt;
  const moved = moveCircle(b, stepX, stepY, canOccupy);
  const resolved =
    moved.blockedX || moved.blockedY
      ? gapAssist(b, stepX, stepY, moved.blockedX, moved.blockedY, canOccupy)
      : moved;
  result.blockedX = resolved.blockedX;
  result.blockedY = resolved.blockedY;
  if (resolved.blockedX) b.vx = 0;
  if (resolved.blockedY) b.vy = 0;

  return result;
}

export function makeBody(x: number, y: number): BodyState {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    dashTime: 0,
    dashCd: 0,
    iframe: 0,
    dashDirX: 1,
    dashDirY: 0,
  };
}
