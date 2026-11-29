import {
  DASH_COOLDOWN,
  DASH_IFRAMES,
  DASH_SPEED,
  DASH_TIME,
  PLAYER_ACCEL,
  PLAYER_FRICTION,
} from '../constants';
import { moveCircle } from '../collision';
import { clampVec } from '../math';
import type { BodyState, MoveInput, MoveResult } from '../types';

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

  if (b.dashTime > 0) {
    const step = DASH_SPEED * dt;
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

  if (input.dash && b.dashCd <= 0) {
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
    b.dashTime = DASH_TIME;
    b.iframe = DASH_IFRAMES;
    b.dashCd = DASH_COOLDOWN;
    result.dashStarted = true;

    const step = DASH_SPEED * dt;
    const moved = moveCircle(b, b.dashDirX * step, b.dashDirY * step, canOccupy);
    result.blockedX = moved.blockedX;
    result.blockedY = moved.blockedY;
    b.vx = b.dashDirX * DASH_SPEED;
    b.vy = b.dashDirY * DASH_SPEED;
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

  const moved = moveCircle(b, b.vx * dt, b.vy * dt, canOccupy);
  result.blockedX = moved.blockedX;
  result.blockedY = moved.blockedY;
  if (moved.blockedX) b.vx = 0;
  if (moved.blockedY) b.vy = 0;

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
