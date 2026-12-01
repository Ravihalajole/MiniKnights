/**
 * Knight — a chubby plate-armoured fighter: a round great helm with glowing
 * eye slits and a red plume, steel pauldrons, a blue tunic with a gold star,
 * a round shield on the back and stubby leather boots.
 */
import { shade, tint } from './palette';
import { bar, disc, dot, oval, poly, rect } from './pixels';
import { boot, eyes, hair, hand, skull, type Skeleton } from './rig';
import type { Look, Palette } from './types';

const INK = 0x0b0e14;
const RED = 0xe0402f;
const RED_LIGHT = 0xff7a5e;

function cloth(pal: Palette): number {
  return pal.cloth;
}

function torso(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const x = f.cx;
  const cy = f.chest.y + 3;
  const base = cloth(pal);
  // Chubby body with a shadowed belly and a lit shoulder.
  oval(ctx, x, cy, 10, 7, base);
  oval(ctx, x + 2, cy + 2, 7, 4, shade(base, 0.13));
  rect(ctx, x - 5, cy - 5, 6, 1, tint(base, 0.3));
  // Skirt over the hips.
  poly(ctx, [
    { x: x - 9, y: cy + 4 },
    { x: x + 9, y: cy + 4 },
    { x: x + 7, y: cy + 8 },
    { x: x - 7, y: cy + 8 },
  ], shade(base, 0.24));
  rect(ctx, x - 7, cy + 7, 14, 1, pal.trimDark);
  // Belt.
  rect(ctx, x - 9, cy + 4, 18, 2, pal.leatherDark);
  rect(ctx, x - 2, cy + 4, 4, 2, pal.trim);
  dot(ctx, x - 1, cy + 4, pal.trimDark);
  if (f.back) {
    // Round shield strapped across the back: bright rim, dark field, gold boss.
    disc(ctx, x, cy - 1, 7, pal.metalDark);
    disc(ctx, x, cy - 1, 6, pal.metalLight);
    disc(ctx, x, cy - 1, 5, shade(base, 0.4));
    disc(ctx, x, cy - 1, 2, pal.trim);
    dot(ctx, x, cy - 1, pal.trimDark);
    dot(ctx, x - 1, cy - 2, tint(pal.trim, 0.45));
    dot(ctx, x + 4, cy - 4, pal.metal);
    return;
  }
  // Steel gorget and a gold star on the tunic.
  rect(ctx, x - 5, cy - 7, 11, 2, pal.metalDark);
  rect(ctx, x - 4, cy - 7, 9, 1, pal.metal);
  const sy = cy - 2;
  dot(ctx, x, sy, pal.trim);
  dot(ctx, x - 1, sy, pal.trim);
  dot(ctx, x + 1, sy, pal.trim);
  dot(ctx, x, sy - 1, pal.trim);
  dot(ctx, x, sy + 1, pal.trim);
  dot(ctx, x - 1, sy - 1, pal.trimDark);
  dot(ctx, x + 1, sy + 1, pal.trimDark);
}

function arms(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const base = cloth(pal);
  for (const [b, far] of [[f.armB, true], [f.armA, false]] as const) {
    const sleeve = far ? shade(base, 0.28) : base;
    bar(ctx, b.a.x, b.a.y, b.b.x, b.b.y, 7, INK);
    bar(ctx, b.b.x, b.b.y, b.c.x, b.c.y, 7, INK);
    bar(ctx, b.a.x, b.a.y, b.b.x, b.b.y, 5, sleeve);
    bar(ctx, b.b.x, b.b.y, b.c.x, b.c.y, 5, sleeve);
    rect(ctx, b.b.x - 2, b.b.y, 2, 3, far ? sleeve : tint(sleeve, 0.22));
    hand(ctx, b.c.x, b.c.y + 1, far ? pal.leatherDark : pal.leather, pal.leatherDark, far ? pal.leather : pal.leatherLight);
    // Round steel pauldron over the shoulder.
    disc(ctx, b.a.x, b.a.y, 4, pal.metalDark);
    disc(ctx, b.a.x, b.a.y - 1, 3, pal.metal);
    dot(ctx, b.a.x - 1, b.a.y - 3, pal.metalLight);
    dot(ctx, b.a.x + 2, b.a.y - 1, pal.metalLight);
    dot(ctx, b.a.x, b.a.y - 1, pal.trim);
  }
}

function legs(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const base = cloth(pal);
  for (const [leg, far] of [[f.legB, true], [f.legA, false]] as const) {
    const legCol = far ? shade(base, 0.28) : base;
    const hx = leg.a.x;
    bar(ctx, hx, leg.a.y - 2, leg.b.x, leg.b.y, 7, INK);
    bar(ctx, leg.b.x, leg.b.y, leg.c.x, leg.c.y, 7, INK);
    bar(ctx, hx, leg.a.y - 2, leg.b.x, leg.b.y, 5, legCol);
    bar(ctx, leg.b.x, leg.b.y, leg.c.x, leg.c.y, 5, legCol);
    boot(ctx, leg.c.x, leg.c.y, far ? pal.leatherDark : pal.leather, pal.leatherDark, f.side, far);
  }
}

function helm(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const h = f.head;
  // Dome with a lit crown and a shadowed rim.
  disc(ctx, h.x, h.y, f.headR, pal.metal);
  rect(ctx, h.x - 4, h.y - 7, 7, 1, pal.metalLight);
  rect(ctx, h.x - 5, h.y - 6, 2, 1, pal.metalLight);
  rect(ctx, h.x + 5, h.y + 3, 2, 3, pal.metalDark);
  // Visor recess.
  const vx = h.x - 6;
  rect(ctx, vx, h.y, 13, 5, INK);
  rect(ctx, vx, h.y, 13, 4, pal.metalDark);
  rect(ctx, vx, h.y, 13, 1, pal.metal);
  rect(ctx, vx, h.y - 1, 13, 1, pal.trim);
  dot(ctx, vx, h.y + 4, pal.trim);
  dot(ctx, vx + 12, h.y + 4, pal.trim);
  if (!f.back) {
    if (f.side) {
      rect(ctx, h.x + 1, h.y + 1, 3, 2, 0x232c3c);
      rect(ctx, h.x + 2, h.y + 1, 2, 2, pal.glow);
      dot(ctx, h.x + 3, h.y + 1, 0xffffff);
    } else {
      rect(ctx, h.x - 4, h.y + 1, 3, 2, 0x232c3c);
      rect(ctx, h.x + 2, h.y + 1, 3, 2, 0x232c3c);
      rect(ctx, h.x - 4, h.y + 1, 2, 2, pal.glow);
      rect(ctx, h.x + 3, h.y + 1, 2, 2, pal.glow);
      dot(ctx, h.x - 3, h.y + 1, 0xffffff);
      dot(ctx, h.x + 3, h.y + 1, 0xffffff);
    }
  }
  // Chin guard.
  rect(ctx, h.x - 5, h.y + 5, 11, 2, pal.metalDark);
  rect(ctx, h.x - 2, h.y + 5, 5, 1, pal.metal);
  if (f.back) {
    rect(ctx, h.x - 1, h.y - 7, 2, 12, pal.metalDark);
    rect(ctx, h.x - 4, h.y + 2, 9, 1, pal.metal);
  }
}

function crest(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const h = f.head;
  const top = h.y - 13;
  if (f.side) {
    // A short feather swept back from the crown of the helm.
    poly(ctx, [
      { x: h.x - 1, y: top + 3 },
      { x: h.x + 1, y: top + 1 },
      { x: h.x + 2, y: top + 3 },
      { x: h.x + 1, y: top + 5 },
      { x: h.x, y: top + 6 },
      { x: h.x - 3, y: top + 5 },
      { x: h.x - 4, y: top + 3 },
    ], RED);
    dot(ctx, h.x, top + 2, RED_LIGHT);
    dot(ctx, h.x - 1, top + 3, RED_LIGHT);
    dot(ctx, h.x, top + 4, RED_LIGHT);
    dot(ctx, h.x - 3, top + 4, shade(RED, 0.3));
    return;
  }
  poly(ctx, [
    { x: h.x - 2, y: top + 2 },
    { x: h.x - 1, y: top },
    { x: h.x + 1, y: top },
    { x: h.x + 2, y: top + 2 },
    { x: h.x + 2, y: top + 5 },
    { x: h.x + 1, y: top + 6 },
    { x: h.x - 1, y: top + 6 },
    { x: h.x - 2, y: top + 5 },
  ], RED);
  dot(ctx, h.x - 1, top + 1, RED_LIGHT);
  dot(ctx, h.x - 1, top + 2, RED_LIGHT);
  dot(ctx, h.x - 1, top + 3, RED_LIGHT);
  dot(ctx, h.x + 1, top + 4, shade(RED, 0.3));
  rect(ctx, h.x - 2, h.y - 8, 5, 1, pal.trimDark);
}

export function drawKnightBody(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  legs(ctx, f, pal);
  torso(ctx, f, pal);
  arms(ctx, f, pal);
}

export function drawKnightHead(
  ctx: CanvasRenderingContext2D,
  f: Skeleton,
  pal: Palette,
  look: Look,
): void {
  if (look.hat !== 0) {
    // A cosmetic hat replaces the helm: show the knight's head underneath.
    skull(ctx, f, pal);
    hair(ctx, f, pal.hair, shade(pal.hair, 0.3), 'short');
    eyes(ctx, f, pal.void);
    return;
  }
  helm(ctx, f, pal);
  crest(ctx, f, pal);
}
