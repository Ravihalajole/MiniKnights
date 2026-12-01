/**
 * Cosmetic headgear. Each hat is drawn around the shared head anchor for all
 * three directions, so a beanie, cap or crown sits correctly on every class.
 * The class-default headgear (hat 0) is part of the class head module.
 */
import { shade } from './palette';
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
  const dark = shade(pal.cloth, 0.42);
  // Tall knit dome.
  oval(ctx, x, t - 2, 4.6, 2.2, dark);
  oval(ctx, x, t - 2, 4.2, 1.9, pal.cloth);
  rect(ctx, x - 3, t - 1, 1, 3, dark);
  rect(ctx, x - 1, t - 2, 1, 3, dark);
  rect(ctx, x + 2, t - 1, 1, 3, dark);
  rect(ctx, x - 2, t - 3, 2, 1, pal.clothLight);
  // Folded cuff.
  rect(ctx, x - 5, t, 10, 2, dark);
  rect(ctx, x - 5, t, 10, 1, pal.cloth);
  for (const dx of [-3, 0, 3]) dot(ctx, x + dx, t + 1, shade(pal.cloth, 0.55));
}

function cap(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const h = f.head;
  const x = h.x;
  const t = h.y - 5;
  const dark = shade(pal.cloth, 0.42);
  const light = pal.clothLight;
  // Crown, panel shading and button.
  rect(ctx, x - 4, t - 2, 8, 4, pal.cloth);
  rect(ctx, x + 2, t - 2, 2, 4, dark);
  rect(ctx, x - 4, t - 2, 3, 1, light);
  rect(ctx, x - 4, t + 1, 8, 1, dark);
  dot(ctx, x, t - 3, light);
  // Brim: dark underside with a lit top edge, forward only.
  if (f.back) return;
  if (f.side) {
    rect(ctx, x + 1, t + 2, 7, 1, dark);
    rect(ctx, x + 2, t + 2, 5, 1, light);
    return;
  }
  rect(ctx, x - 6, t + 2, 12, 1, dark);
  rect(ctx, x - 5, t + 2, 9, 1, light);
}

function crown(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const h = f.head;
  const x = h.x;
  const base = h.y - 5;
  // Band.
  rect(ctx, x - 5, base + 1, 10, 2, GOLD_DARK);
  rect(ctx, x - 5, base + 1, 10, 1, GOLD);
  // Three points.
  for (const dx of [-4, 0, 4]) {
    poly(ctx, [
      { x: x + dx - 2, y: base + 1 },
      { x: x + dx + 2, y: base + 1 },
      { x: x + dx + 1, y: base - 2 },
      { x: x + dx, y: base - 3 },
      { x: x + dx - 1, y: base - 2 },
    ], GOLD);
    dot(ctx, x + dx, base - 1, pal.clothLight);
  }
  dot(ctx, x - 3, base + 1, GEM);
  dot(ctx, x, base + 1, pal.glow);
  dot(ctx, x + 3, base + 1, GEM);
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
      // 0 = class headgear (already drawn), 1 = bare head.
      return;
  }
}
