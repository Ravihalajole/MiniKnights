/**
 * Cosmetic headgear for the chubby 48-px heads. Each hat is drawn around the
 * shared head anchor for all three directions, so a beanie, cap or crown sits
 * correctly on every class. Hat 0 is the class headgear, drawn by the class.
 */
import { shade, tint } from './palette';
import { dot, oval, poly, rect } from './pixels';
import type { Skeleton } from './rig';
import type { Look, Palette } from './types';

const GOLD = 0xf2c14e;
const GOLD_DARK = 0xa97c22;
const GEM = 0xe0445c;

function beanie(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const h = f.head;
  const x = h.x;
  const t = h.y - 5;
  const dark = shade(pal.cloth, 0.35);
  const light = tint(pal.cloth, 0.25);
  // Knitted dome.
  oval(ctx, x, t - 1, 8, 4, dark);
  oval(ctx, x, t - 1, 7, 3, pal.cloth);
  rect(ctx, x - 5, t - 1, 1, 3, dark);
  rect(ctx, x - 2, t - 2, 1, 3, dark);
  rect(ctx, x + 2, t - 2, 1, 3, dark);
  rect(ctx, x + 4, t - 1, 1, 3, dark);
  rect(ctx, x - 3, t - 3, 4, 1, light);
  // Pompom.
  oval(ctx, x, t - 5, 2, 1, dark);
  oval(ctx, x, t - 5, 1, 1, light);
  // Folded cuff over the brow.
  rect(ctx, x - 8, t + 2, 17, 2, dark);
  rect(ctx, x - 8, t + 2, 17, 1, pal.cloth);
  for (const dx of [-6, -3, 0, 3, 6]) dot(ctx, x + dx, t + 3, light);
}

function cap(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const h = f.head;
  const x = h.x;
  const t = h.y - 5;
  const dark = shade(pal.cloth, 0.35);
  const light = tint(pal.cloth, 0.25);
  // Rounded crown.
  oval(ctx, x, t, 8, 4, dark);
  oval(ctx, x, t, 7, 3, pal.cloth);
  rect(ctx, x + 3, t - 2, 4, 4, dark);
  rect(ctx, x - 4, t - 2, 4, 1, light);
  dot(ctx, x, t - 4, light);
  // Forward brim.
  if (f.back) return;
  if (f.side) {
    rect(ctx, x + 3, t + 3, 8, 2, dark);
    rect(ctx, x + 4, t + 3, 6, 1, light);
    return;
  }
  rect(ctx, x - 8, t + 3, 16, 2, dark);
  rect(ctx, x - 7, t + 3, 13, 1, light);
}

function crown(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const h = f.head;
  const x = h.x;
  const base = h.y - 5;
  // Band.
  rect(ctx, x - 7, base + 1, 15, 2, GOLD_DARK);
  rect(ctx, x - 7, base + 1, 15, 1, GOLD);
  // Three points.
  for (const dx of [-5, 0, 5]) {
    poly(ctx, [
      { x: x + dx - 2, y: base + 1 },
      { x: x + dx + 3, y: base + 1 },
      { x: x + dx + 1, y: base - 3 },
      { x: x + dx, y: base - 4 },
      { x: x + dx - 1, y: base - 3 },
    ], GOLD);
    dot(ctx, x + dx, base - 1, tint(GOLD, 0.4));
  }
  dot(ctx, x - 4, base + 1, GEM);
  dot(ctx, x, base + 1, pal.glow);
  dot(ctx, x + 4, base + 1, GEM);
}

export function drawHeadgear(
  ctx: CanvasRenderingContext2D,
  f: Skeleton,
  pal: Palette,
  look: Look,
): void {
  switch (look.hat) {
    case 2:
      beanie(ctx, f, pal);
      return;
    case 3:
      cap(ctx, f, pal);
      return;
    case 4:
      crown(ctx, f, pal);
      return;
    default:
      return;
  }
}
