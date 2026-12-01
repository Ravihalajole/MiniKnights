/**
 * Integer pixel raster for the player sprites.
 *
 * The characters are drawn on a 48×48 pixel grid and every primitive fills
 * whole pixels, so the result is a genuine sprite: hard edges, flat colours,
 * no anti-aliasing. All coordinates are rounded to integers before drawing.
 */
import { css } from '../palette';

export interface Px {
  x: number;
  y: number;
}

export function px(x: number, y: number): Px {
  return { x: Math.round(x), y: Math.round(y) };
}

export function rect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: number,
): void {
  const x0 = Math.round(x);
  const y0 = Math.round(y);
  const x1 = Math.round(x + w);
  const y1 = Math.round(y + h);
  if (x1 <= x0 || y1 <= y0) return;
  ctx.fillStyle = css(color);
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
}

export function dot(ctx: CanvasRenderingContext2D, x: number, y: number, color: number): void {
  ctx.fillStyle = css(color);
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

/** Filled ellipse, rasterised row by row so the edge is a clean pixel stair. */
export function oval(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: number,
): void {
  const c = Math.round(cx);
  const cyi = Math.round(cy);
  const ryi = Math.max(1, Math.round(ry));
  ctx.fillStyle = css(color);
  for (let dy = -ryi; dy <= ryi; dy++) {
    const t = 1 - (dy * dy) / (ryi * ryi);
    if (t < 0) continue;
    const dx = Math.floor(Math.max(0, rx) * Math.sqrt(t));
    ctx.fillRect(c - dx, cyi + dy, dx * 2 + 1, 1);
  }
}

export function disc(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: number): void {
  oval(ctx, cx, cy, r, r, color);
}

/** Even-odd scanline fill. Points are rounded to integer pixel coordinates. */
export function poly(ctx: CanvasRenderingContext2D, points: Px[], color: number): void {
  if (points.length < 3) return;
  const pts = points.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) }));
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  ctx.fillStyle = css(color);
  const xs: number[] = [];
  for (let y = minY; y <= maxY; y++) {
    xs.length = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i]!;
      const b = pts[(i + 1) % pts.length]!;
      if (a.y === b.y) continue;
      const sy = y + 0.5;
      if (sy >= Math.min(a.y, b.y) && sy < Math.max(a.y, b.y)) {
        xs.push(a.x + ((sy - a.y) / (b.y - a.y)) * (b.x - a.x));
      }
    }
    xs.sort((m, n) => m - n);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const x0 = Math.round(xs[i]!);
      const x1 = Math.round(xs[i + 1]!);
      if (x1 > x0) ctx.fillRect(x0, y, x1 - x0, 1);
    }
  }
}

/** 1 px Bresenham line. */
export function line(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: number,
): void {
  let ax = Math.round(x0);
  let ay = Math.round(y0);
  const bx = Math.round(x1);
  const by = Math.round(y1);
  ctx.fillStyle = css(color);
  const dx = Math.abs(bx - ax);
  const dy = -Math.abs(by - ay);
  const sx = ax < bx ? 1 : -1;
  const sy = ay < by ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    ctx.fillRect(ax, ay, 1, 1);
    if (ax === bx && ay === by) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      ax += sx;
    }
    if (e2 <= dx) {
      err += dx;
      ay += sy;
    }
  }
}

/** Thick line: a run of square stamps, which stays crisp on the pixel grid. */
export function bar(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  width: number,
  color: number,
): void {
  const w = Math.max(1, Math.round(width));
  const half = Math.floor(w / 2);
  let ax = Math.round(x0);
  let ay = Math.round(y0);
  const bx = Math.round(x1);
  const by = Math.round(y1);
  ctx.fillStyle = css(color);
  const dx = Math.abs(bx - ax);
  const dy = -Math.abs(by - ay);
  const sx = ax < bx ? 1 : -1;
  const sy = ay < by ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    ctx.fillRect(ax - half, ay - half, w, w);
    if (ax === bx && ay === by) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      ax += sx;
    }
    if (e2 <= dx) {
      err += dx;
      ay += sy;
    }
  }
}

/** A limb with a dark rim: the sprite convention for separable arms and legs. */
export function limb(
  ctx: CanvasRenderingContext2D,
  a: Px,
  b: Px,
  c: Px,
  width: number,
  color: number,
  rim: number,
): void {
  bar(ctx, a.x, a.y, b.x, b.y, width + 2, rim);
  bar(ctx, b.x, b.y, c.x, c.y, width + 2, rim);
  bar(ctx, a.x, a.y, b.x, b.y, width, color);
  bar(ctx, b.x, b.y, c.x, c.y, width, color);
}

/** One horizontal run on the pixel grid, from x0 to x1 inclusive. */
export function run(
  ctx: CanvasRenderingContext2D,
  y: number,
  x0: number,
  x1: number,
  color: number,
): void {
  rect(ctx, x0, y, x1 - x0 + 1, 1, color);
}

/** A silhouette row: vertical offset, then the first and last column. */
export type Row = readonly [dy: number, x0: number, x1: number];

/** Fill a silhouette written as rows of `[dy, left, right]` offsets. */
export function rowShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rows: readonly Row[],
  color: number,
): void {
  for (const [dy, x0, x1] of rows) run(ctx, y + dy, x + x0, x + x1, color);
}
