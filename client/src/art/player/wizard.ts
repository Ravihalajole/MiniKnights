/**
 * Wizard — a floor-length robe, wide sleeves, a white beard and the pointed
 * star hat. The robe and hat carry the silhouette even when the cloth is
 * recoloured by the player.
 */
import { shade } from './palette';
import { dot, limb, oval, poly, rect } from './pixels';
import { boot, eyes, hair, hand, skull, type Skeleton } from './rig';
import type { Look, Palette } from './types';

const INK = 0x0b0e14;
const STAR = 0xffd166;

function robe(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const x = f.cx;
  const top = f.chest.y - 2;
  // The hem clears the ankles so the boots show on every step.
  const hem = 27;
  if (f.side) {
    poly(ctx, [
      { x: x - 4, y: top },
      { x: x + 4, y: top },
      { x: x + 6, y: hem - 3 },
      { x: x + 2, y: hem },
      { x: x - 5 - f.cape * 2, y: hem },
      { x: x - 8 - f.cape * 3, y: hem - 4 },
      { x: x - 5, y: top + 4 },
    ], pal.cloth);
    rect(ctx, x - 6 - f.cape * 2, hem - 1, 12, 2, pal.trimDark);
    rect(ctx, x - 6 - f.cape * 2, hem - 1, 12, 1, pal.trim);
    rect(ctx, x - 3, top + 1, 2, hem - top - 2, pal.clothDark);
    return;
  }
  const flare = 6 + Math.round(f.cape * 1.5);
  poly(ctx, [
    { x: x - 4, y: top },
    { x: x + 4, y: top },
    { x: x + flare, y: hem },
    { x: x - flare, y: hem },
  ], pal.cloth);
  // Lit left edge, shadowed right edge and a centre fold.
  poly(ctx, [
    { x: x - 4, y: top },
    { x: x - 2, y: top },
    { x: x - flare + 2, y: hem },
    { x: x - flare, y: hem },
  ], pal.clothLight);
  poly(ctx, [
    { x: x + 2, y: top },
    { x: x + 4, y: top },
    { x: x + flare, y: hem },
    { x: x + flare - 2, y: hem },
  ], pal.clothDark);
  rect(ctx, x - 1, top + 3, 2, hem - top - 3, pal.clothDark);
  // Gold hem.
  rect(ctx, x - flare, hem - 1, flare * 2, 2, pal.trimDark);
  rect(ctx, x - flare, hem - 1, flare * 2, 1, pal.trim);
  // Sash and star buckle.
  rect(ctx, x - flare + 1, f.chest.y + 3, flare * 2 - 2, 2, pal.trimDark);
  rect(ctx, x - flare + 1, f.chest.y + 3, flare * 2 - 2, 1, pal.trim);
  dot(ctx, x, f.chest.y + 3, STAR);
}

function sleeves(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const draw = (b: Skeleton['armA'], far: boolean): void => {
    const sleeve = far ? shade(pal.cloth, 0.3) : pal.cloth;
    limb(ctx, b.a, b.b, b.c, 3, sleeve, shade(sleeve, 0.45));
    // Wide cuff.
    rect(ctx, b.c.x - 2, b.c.y - 2, 4, 2, far ? pal.trimDark : pal.trim);
    hand(ctx, b.c.x, b.c.y + 1, far ? pal.skinDark : pal.skin, pal.skinDark);
  };
  if (f.side) {
    draw(f.armB, true);
    draw(f.armA, false);
    return;
  }
  draw(f.armB, true);
  draw(f.armA, false);
}

function backStar(ctx: CanvasRenderingContext2D, f: Skeleton): void {
  const x = f.cx;
  const y = f.chest.y + 2;
  rect(ctx, x - 1, y - 3, 2, 7, STAR);
  rect(ctx, x - 3, y - 1, 7, 2, STAR);
  dot(ctx, x - 2, y - 2, STAR);
  dot(ctx, x + 1, y - 2, STAR);
  dot(ctx, x - 2, y + 1, STAR);
  dot(ctx, x + 1, y + 1, STAR);
}

function drawBody(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  // Boots first, so the hem overlaps their tops and the steps read.
  boot(ctx, f.legB.c.x, f.legB.c.y, shade(pal.boot, 0.55), INK, f.side);
  boot(ctx, f.legA.c.x, f.legA.c.y, pal.boot, INK, f.side);
  robe(ctx, f, pal);
  if (f.back) backStar(ctx, f);
  sleeves(ctx, f, pal);
}

export function drawWizardBody(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  drawBody(ctx, f, pal);
}

/* ------------------------------------------------------------------ */
/* Head                                                                */
/* ------------------------------------------------------------------ */

function beard(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const h = f.head;
  const c = pal.hair;
  const dark = shade(c, 0.2);
  if (f.back) return;
  if (f.side) {
    rect(ctx, h.x + 1, h.y + 1, 4, 3, c);
    rect(ctx, h.x + 2, h.y + 4, 3, 2, c);
    rect(ctx, h.x + 3, h.y + 2, 1, 4, dark);
    return;
  }
  rect(ctx, h.x - 4, h.y + 2, 8, 2, c);
  rect(ctx, h.x - 3, h.y + 4, 6, 2, c);
  rect(ctx, h.x - 2, h.y + 6, 4, 1, c);
  rect(ctx, h.x - 1, h.y + 4, 2, 3, dark);
}

function hat(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const h = f.head;
  const x = h.x;
  const y = h.y;
  const cloth = pal.cloth;
  const dark = pal.clothDark;
  // Wide brim sitting on the brow.
  if (f.side) {
    rect(ctx, x - 7, y - 3, 16, 2, dark);
    rect(ctx, x - 6, y - 3, 14, 1, cloth);
  } else {
    rect(ctx, x - 8, y - 3, 17, 2, dark);
    rect(ctx, x - 7, y - 3, 15, 1, cloth);
  }
  // Tall cone from the brim to the top of the frame, with a lit left face.
  poly(ctx, [
    { x: x - 4, y: y - 4 },
    { x: x + 4, y: y - 4 },
    { x: x + 2, y: y - 8 },
    { x: x + 1, y: y - 8 },
  ], cloth);
  rect(ctx, x - 3, y - 7, 1, 3, dark);
  rect(ctx, x - 1, y - 8, 1, 1, pal.clothLight);
  // Gold band and star.
  rect(ctx, x - 4, y - 4, 8, 1, pal.trim);
  const sx = x + 1;
  const sy = y - 6;
  dot(ctx, sx, sy, STAR);
  dot(ctx, sx - 1, sy, STAR);
  dot(ctx, sx + 1, sy, STAR);
  dot(ctx, sx, sy - 1, STAR);
  dot(ctx, sx, sy + 1, STAR);
}

export function drawWizardHead(
  ctx: CanvasRenderingContext2D,
  f: Skeleton,
  pal: Palette,
  look: Look,
): void {
  skull(ctx, f, pal);
  hair(ctx, f, pal.hair, shade(pal.hair, 0.25), 'long');
  beard(ctx, f, pal);
  eyes(ctx, f, pal.void, pal.glow);
  if (look.hat === 0) hat(ctx, f, pal);
}
