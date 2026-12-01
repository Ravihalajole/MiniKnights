/**
 * Wizard — a chubby robed spellcaster: a wide pointed hat with a gold star,
 * a big white beard, glowing eyes and a floor-length purple robe. The robe
 * clears the ankles so the boots read on every step.
 */
import { shade, tint } from './palette';
import { bar, dot, oval, poly, rect } from './pixels';
import { boot, eyes, hair, hand, skull, type Skeleton } from './rig';
import type { Look, Palette } from './types';

const INK = 0x0b0e14;
const STAR = 0xffd166;

function robe(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const x = f.cx;
  const top = f.chest.y - 3;
  const hem = 40;
  const base = pal.cloth;
  const light = tint(base, 0.22);
  const dark = shade(base, 0.3);
  if (f.side) {
    poly(ctx, [
      { x: x - 5, y: top },
      { x: x + 5, y: top },
      { x: x + 7, y: hem - 3 },
      { x: x + 3, y: hem },
      { x: x - 6 - f.cape * 2, y: hem },
      { x: x - 9 - f.cape * 3, y: hem - 4 },
      { x: x - 6, y: top + 4 },
    ], base);
    rect(ctx, x - 6 - f.cape * 2, hem - 1, 13, 2, pal.trimDark);
    rect(ctx, x - 6 - f.cape * 2, hem - 1, 13, 1, pal.trim);
    rect(ctx, x - 3, top + 2, 2, hem - top - 3, dark);
    return;
  }
  const flare = 10 + Math.round(f.cape * 2);
  poly(ctx, [
    { x: x - 5, y: top },
    { x: x + 5, y: top },
    { x: x + flare, y: hem },
    { x: x - flare, y: hem },
  ], base);
  poly(ctx, [
    { x: x - 5, y: top },
    { x: x - 2, y: top },
    { x: x - flare + 3, y: hem },
    { x: x - flare, y: hem },
  ], light);
  poly(ctx, [
    { x: x + 2, y: top },
    { x: x + 5, y: top },
    { x: x + flare, y: hem },
    { x: x + flare - 2, y: hem },
  ], dark);
  rect(ctx, x - 1, top + 3, 2, hem - top - 3, dark);
  rect(ctx, x - flare, hem - 2, flare * 2, 2, pal.trimDark);
  rect(ctx, x - flare, hem - 2, flare * 2, 1, pal.trim);
  // Sash.
  rect(ctx, x - flare + 2, f.hip.y - 2, flare * 2 - 4, 2, pal.trimDark);
  rect(ctx, x - flare + 2, f.hip.y - 2, flare * 2 - 4, 1, pal.trim);
  dot(ctx, x, f.hip.y - 2, STAR);
}

function sleeves(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  for (const [b, far] of [[f.armB, true], [f.armA, false]] as const) {
    const sleeve = far ? shade(pal.cloth, 0.3) : pal.cloth;
    bar(ctx, b.a.x, b.a.y, b.b.x, b.b.y, 8, INK);
    bar(ctx, b.b.x, b.b.y, b.c.x, b.c.y, 8, INK);
    bar(ctx, b.a.x, b.a.y, b.b.x, b.b.y, 6, sleeve);
    bar(ctx, b.b.x, b.b.y, b.c.x, b.c.y, 6, sleeve);
    rect(ctx, b.c.x - 3, b.c.y - 2, 6, 2, far ? pal.trimDark : pal.trim);
    hand(ctx, b.c.x, b.c.y + 2, far ? pal.skinDark : pal.skin, pal.skinDark, pal.skinLight);
  }
}

function backStar(ctx: CanvasRenderingContext2D, f: Skeleton): void {
  const x = f.cx;
  const y = f.chest.y + 1;
  rect(ctx, x - 1, y - 4, 2, 9, STAR);
  rect(ctx, x - 4, y - 1, 9, 2, STAR);
  dot(ctx, x - 3, y - 3, STAR);
  dot(ctx, x + 2, y - 3, STAR);
  dot(ctx, x - 3, y + 2, STAR);
  dot(ctx, x + 2, y + 2, STAR);
}

function drawBody(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  // Boots first, so the hem overlaps their tops.
  boot(ctx, f.legB.c.x, f.legB.c.y, shade(pal.boot, 0.4), INK, f.side, true);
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
  const dark = shade(c, 0.22);
  const light = tint(c, 0.5);
  if (f.back) return;
  if (f.side) {
    // Beard sweeping down the chest, one tone back.
    poly(ctx, [
      { x: h.x + 1, y: h.y + 2 },
      { x: h.x + 7, y: h.y + 4 },
      { x: h.x + 6, y: h.y + 10 },
      { x: h.x + 3, y: h.y + 14 },
      { x: h.x + 1, y: h.y + 8 },
    ], c);
    rect(ctx, h.x + 4, h.y + 6, 2, 6, dark);
    dot(ctx, h.x + 2, h.y + 4, light);
    return;
  }
  poly(ctx, [
    { x: h.x - 6, y: h.y + 3 },
    { x: h.x + 6, y: h.y + 3 },
    { x: h.x + 5, y: h.y + 10 },
    { x: h.x + 2, y: h.y + 14 },
    { x: h.x - 1, y: h.y + 11 },
    { x: h.x - 4, y: h.y + 14 },
    { x: h.x - 6, y: h.y + 7 },
  ], c);
  rect(ctx, h.x - 4, h.y + 4, 3, 7, light);
  rect(ctx, h.x + 2, h.y + 5, 2, 7, dark);
  rect(ctx, h.x - 3, h.y + 3, 7, 2, light);
  dot(ctx, h.x, h.y + 4, dark);
}

function hat(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const h = f.head;
  const base = h.y - 5;
  const cloth = pal.cloth;
  const dark = shade(cloth, 0.28);
  // Wide brim with a lifted front in profile.
  if (f.side) {
    oval(ctx, h.x, base + 1, 13, 3, dark);
    oval(ctx, h.x + 1, base + 1, 12, 2, cloth);
    rect(ctx, h.x - 10, base + 2, 22, 1, shade(cloth, 0.2));
  } else {
    oval(ctx, h.x, base + 1, 14, 3, dark);
    oval(ctx, h.x, base + 1, 13, 2, cloth);
    rect(ctx, h.x - 12, base + 2, 25, 1, shade(cloth, 0.2));
  }
  // Cone with a bent tip, from the brim to the top of the frame.
  poly(ctx, [
    { x: h.x - 6, y: base },
    { x: h.x + 6, y: base },
    { x: h.x + 4, y: base - 4 },
    { x: h.x + 5, y: base - 7 },
    { x: h.x + 2, y: base - 6 },
    { x: h.x, y: base - 3 },
  ], cloth);
  rect(ctx, h.x - 4, base - 2, 2, 2, dark);
  rect(ctx, h.x - 5, base, 11, 1, pal.trim);
  rect(ctx, h.x - 4, base, 9, 1, pal.trimDark);
  // Star on the cone.
  const sx = h.x + 1;
  const sy = base - 3;
  dot(ctx, sx, sy, STAR);
  dot(ctx, sx - 1, sy, STAR);
  dot(ctx, sx + 1, sy, STAR);
  dot(ctx, sx, sy - 1, STAR);
  dot(ctx, sx, sy + 1, STAR);
}

function drawHead(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const h = f.head;
  // Hair at the back, face, then the beard over the chin.
  oval(ctx, h.x, h.y - 1, 8, 7.4, pal.hair);
  skull(ctx, f, pal);
  // White brows.
  rect(ctx, h.x - 6, h.y - 3, 4, 1, pal.hair);
  rect(ctx, h.x + 2, h.y - 3, 4, 1, pal.hair);
  rect(ctx, h.x - 6, h.y - 2, 3, 1, shade(pal.hair, 0.2));
  rect(ctx, h.x + 3, h.y - 2, 3, 1, shade(pal.hair, 0.2));
  // Nose.
  rect(ctx, h.x - 1, h.y + 1, 2, 2, pal.skinDark);
  dot(ctx, h.x - 1, h.y + 1, pal.skinLight);
  eyes(ctx, f, pal.void, pal.glow);
  beard(ctx, f, pal);
  if (f.side) {
    rect(ctx, h.x - 8, h.y, 2, 7, pal.hair);
    rect(ctx, h.x - 8, h.y + 5, 2, 3, shade(pal.hair, 0.2));
  } else {
    rect(ctx, h.x - 8, h.y + 1, 2, 7, pal.hair);
    rect(ctx, h.x + 6, h.y + 1, 2, 7, pal.hair);
  }
  hat(ctx, f, pal);
}

export function drawWizardHead(
  ctx: CanvasRenderingContext2D,
  f: Skeleton,
  pal: Palette,
  look: Look,
): void {
  if (look.hat === 0) {
    drawHead(ctx, f, pal);
    return;
  }
  skull(ctx, f, pal);
  hair(ctx, f, pal.hair, shade(pal.hair, 0.3), 'long');
  eyes(ctx, f, pal.void, pal.glow);
  rect(ctx, f.head.x - 6, f.head.y - 3, 4, 1, pal.hair);
  rect(ctx, f.head.x + 2, f.head.y - 3, 4, 1, pal.hair);
}

