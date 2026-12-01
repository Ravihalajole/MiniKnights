/**
 * Cosmetic headgear. Each hat is drawn around the shared head anchor for all
 * three directions, so a beanie, cap or crown sits correctly on every class.
 */
import { darken, lighten } from '../palette';
import type { Look, Palette } from './types';
import { ell, poly, pt, rr, seg, type Skeleton } from './rig';

function beanie(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const { head } = f;
  const x = head.x;
  const y = head.y;
  const c = pal.cloth;
  const dark = darken(c, 0.3);
  ell(ctx, x, y - 4.6, 9.4, 7.4, dark);
  ell(ctx, x, y - 5, 8.8, 6.8, c);
  // Folded cuff.
  rr(ctx, x - 9.2, y - 5.2, 18.4, 3.8, 1.6, dark);
  rr(ctx, x - 9.2, y - 5.2, 18.4, 1.2, 0.5, lighten(c, 0.28), 0.45);
  for (let i = -6; i <= 6; i += 3) seg(ctx, [pt(x + i, y - 5), pt(x + i, y - 1.6)], 0.7, darken(c, 0.45), 0.7);
  // Knit ribs on the dome.
  for (let i = -4; i <= 4; i += 4) seg(ctx, [pt(x + i, y - 10.6), pt(x + i * 0.4, y - 6.2)], 0.7, lighten(c, 0.18), 0.45);
  ell(ctx, x, y - 11.8, 2.4, 2.4, lighten(c, 0.1));
  ell(ctx, x - 0.7, y - 12.4, 1, 1, lighten(c, 0.5), 0.5);
}

function cap(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const { head } = f;
  const x = head.x;
  const y = head.y;
  const c = pal.cloth;
  const dark = darken(c, 0.3);
  ell(ctx, x, y - 4.8, 8.8, 6.8, dark);
  ell(ctx, x, y - 5.2, 8.2, 6.2, c);
  // Seams.
  seg(ctx, [pt(x, y - 11.2), pt(x, y - 5.2)], 0.8, dark, 0.55);
  seg(ctx, [pt(x - 5.4, y - 9), pt(x - 4, y - 3.4)], 0.7, dark, 0.35);
  seg(ctx, [pt(x + 5.4, y - 9), pt(x + 4, y - 3.4)], 0.7, dark, 0.35);
  ell(ctx, x, y - 11.4, 1.3, 1.3, lighten(c, 0.2));
  // Brim.
  if (f.back) return;
  if (f.side) {
    poly(
      ctx,
      [pt(x + 2, y - 6), pt(x + 13.4, y - 5.4), pt(x + 13, y - 3.2), pt(x + 2, y - 3.6)],
      dark,
    );
    poly(ctx, [pt(x + 2.4, y - 5.7), pt(x + 12.4, y - 5.2), pt(x + 12, y - 4.4), pt(x + 2.4, y - 4.6)], lighten(c, 0.18), 0.4);
    return;
  }
  rr(ctx, x - 10.4, y - 5, 20.8, 2.8, 1.2, dark);
  rr(ctx, x - 10.4, y - 5, 20.8, 1, 0.4, lighten(c, 0.22), 0.4);
}

function crown(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const { head } = f;
  const x = head.x;
  const y = head.y - 6.6;
  const c = pal.trim;
  const dark = darken(c, 0.32);
  poly(
    ctx,
    [
      pt(x - 8.6, y + 2.6),
      pt(x - 9.6, y - 4.4),
      pt(x - 5.6, y - 1),
      pt(x - 3, y - 6),
      pt(x, y - 1.8),
      pt(x + 3, y - 6),
      pt(x + 5.6, y - 1),
      pt(x + 9.6, y - 4.4),
      pt(x + 8.6, y + 2.6),
    ],
    c,
  );
  rr(ctx, x - 8.6, y + 0.4, 17.2, 3, 1, dark);
  rr(ctx, x - 8.6, y + 0.4, 17.2, 1.2, 0.5, lighten(c, 0.35), 0.5);
  // Jewels: one in each point and a ruby in the band.
  for (const dx of [-6.2, 0, 6.2]) ell(ctx, x + dx, y - 0.6, 1.2, 1.2, pal.glow);
  ell(ctx, x, y + 1.9, 1.5, 1.2, 0xe0445c);
  ell(ctx, x - 0.4, y + 1.5, 0.5, 0.4, 0xf7faff, 0.7);
}

/** Draws cosmetic headgear; class headgear and bare hair are handled by the outfit. */
export function drawHeadgear(
  ctx: CanvasRenderingContext2D,
  f: Skeleton,
  pal: Palette,
  look: Look,
): void {
  if (look.hat === 2) beanie(ctx, f, pal);
  else if (look.hat === 3) cap(ctx, f, pal);
  else if (look.hat === 4) crown(ctx, f, pal);
}
