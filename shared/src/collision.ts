import type { Vec2 } from './types';

export interface GridRayHit {
  hit: boolean;
  x: number;
  y: number;
  nx: number;
  ny: number;
  t: number;
  tx: number;
  ty: number;
}

export function circleRectOverlap(
  cx: number,
  cy: number,
  r: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
): boolean {
  const nx = Math.max(rx, Math.min(cx, rx + rw));
  const ny = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy <= r * r;
}

/**
 * True when a circle at (x,y) overlaps any tile for which isSolid returns true.
 * Checks only the tiles inside the circle's bounding box.
 */
export function circleHitsGrid(
  x: number,
  y: number,
  r: number,
  width: number,
  height: number,
  tileSize: number,
  isSolid: (tx: number, ty: number) => boolean,
): boolean {
  const minTx = Math.floor((x - r) / tileSize);
  const maxTx = Math.floor((x + r) / tileSize);
  const minTy = Math.floor((y - r) / tileSize);
  const maxTy = Math.floor((y + r) / tileSize);

  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      if (tx < 0 || ty < 0 || tx >= width || ty >= height) return true;
      if (!isSolid(tx, ty)) continue;
      if (circleRectOverlap(x, y, r, tx * tileSize, ty * tileSize, tileSize, tileSize)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Moves a circle with axis-separated collision so it slides along walls.
 * Returns which axes were blocked. Mutates pos in place.
 */
export function moveCircle(
  pos: Vec2,
  dx: number,
  dy: number,
  canOccupy: (x: number, y: number) => boolean,
): { blockedX: boolean; blockedY: boolean } {
  let blockedX = false;
  let blockedY = false;

  if (dx !== 0) {
    if (canOccupy(pos.x + dx, pos.y)) pos.x += dx;
    else blockedX = true;
  }
  if (dy !== 0) {
    if (canOccupy(pos.x, pos.y + dy)) pos.y += dy;
    else blockedY = true;
  }
  return { blockedX, blockedY };
}

/**
 * Segment vs tile grid using DDA. Returns the first solid tile entry point,
 * its normal and normalized time t in [0,1].
 */
export function raycastGrid(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  tileSize: number,
  isSolid: (tx: number, ty: number) => boolean,
): GridRayHit {
  const dx = x1 - x0;
  const dy = y1 - y0;

  let tx = Math.floor(x0 / tileSize);
  let ty = Math.floor(y0 / tileSize);

  const stepX = dx > 0 ? 1 : dx < 0 ? -1 : 0;
  const stepY = dy > 0 ? 1 : dy < 0 ? -1 : 0;

  const tDeltaX = stepX === 0 ? Infinity : Math.abs(tileSize / dx);
  const tDeltaY = stepY === 0 ? Infinity : Math.abs(tileSize / dy);

  let tMaxX =
    stepX === 0
      ? Infinity
      : stepX > 0
        ? ((tx + 1) * tileSize - x0) / dx
        : (x0 - tx * tileSize) / -dx;
  let tMaxY =
    stepY === 0
      ? Infinity
      : stepY > 0
        ? ((ty + 1) * tileSize - y0) / dy
        : (y0 - ty * tileSize) / -dy;

  if (isSolid(tx, ty)) {
    return { hit: true, x: x0, y: y0, nx: 0, ny: 0, t: 0, tx, ty };
  }

  for (let i = 0; i < 512; i++) {
    const t = Math.min(tMaxX, tMaxY);
    if (t > 1) break;

    let nx = 0;
    let ny = 0;
    if (tMaxX < tMaxY) {
      tx += stepX;
      tMaxX += tDeltaX;
      nx = -stepX;
    } else {
      ty += stepY;
      tMaxY += tDeltaY;
      ny = -stepY;
    }

    if (isSolid(tx, ty)) {
      const hx = x0 + dx * t;
      const hy = y0 + dy * t;
      return { hit: true, x: hx, y: hy, nx, ny, t, tx, ty };
    }
  }

  return { hit: false, x: x1, y: y1, nx: 0, ny: 0, t: 1, tx, ty };
}

/** Reflects a velocity around a surface normal (unit normal expected). */
export function reflect(vx: number, vy: number, nx: number, ny: number): { x: number; y: number } {
  const dot = vx * nx + vy * ny;
  return { x: vx - 2 * dot * nx, y: vy - 2 * dot * ny };
}
