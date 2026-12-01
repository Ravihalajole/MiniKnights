/**
 * Knight — chunky plate armour, a barred steel visor and a red plume.
 *
 * Blue plate with steel pauldrons, gauntlets and knee cops; a round shield on
 * the back. Drawn from the reference sheet, one pixel at a time.
 */
import { shade } from './palette';
import { dot, limb, oval, poly, rect } from './pixels';
import { boot, eyes, hair, skull, type Skeleton } from './rig';
import type { Look, Palette } from './types';

const INK = 0x0b0e14;
const PLUME = 0xe0402f;
const PLUME_DARK = 0x9d2418;
const PLUME_LIGHT = 0xff7a5e;

/* ------------------------------------------------------------------ */
/* Shared body parts                                                   */
/* ------------------------------------------------------------------ */

function leg(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette, b: Skeleton['legA'], far: boolean): void {
  const cloth = far ? shade(pal.cloth, 0.26) : pal.cloth;
  limb(ctx, b.a, b.b, b.c, 3, cloth, shade(cloth, 0.42));
  // Knee cop.
  rect(ctx, b.b.x - 1, b.b.y - 1, 3, 2, far ? pal.metalDark : pal.metal);
  dot(ctx, b.b.x - 1, b.b.y - 1, pal.metalLight);
  boot(ctx, b.c.x, b.c.y, far ? shade(pal.leather, 0.25) : pal.leather, INK, f.side);
}

function arm(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette, b: Skeleton['armA'], far: boolean): void {
  const cloth = far ? shade(pal.cloth, 0.26) : pal.cloth;
  limb(ctx, b.a, b.b, b.c, 3, cloth, shade(cloth, 0.42));
  // Gauntlet.
  rect(ctx, b.c.x - 1, b.c.y - 1, 3, 3, far ? pal.metalDark : pal.metal);
  rect(ctx, b.c.x - 1, b.c.y - 1, 3, 1, far ? pal.metal : pal.metalLight);
}

function pauldron(ctx: CanvasRenderingContext2D, x: number, y: number, pal: Palette, far: boolean): void {
  oval(ctx, x, y, 3, 2.4, far ? pal.metalDark : pal.metalDark);
  oval(ctx, x, y - 1, 2.4, 1.6, far ? pal.metal : pal.metal);
  rect(ctx, x - 2, y - 2, 2, 1, pal.metalLight);
}

/** Blue plate with a gold belt and buckle. */
function torso(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette, narrow: boolean): void {
  const x = f.cx;
  const top = f.chest.y - 2;
  const half = narrow ? 4 : 5;
  poly(ctx, [
    { x: x - half, y: top },
    { x: x + half, y: top },
    { x: x + half, y: top + 6 },
    { x: x - half, y: top + 6 },
  ], pal.cloth);
  rect(ctx, x - half, top, 2, 6, pal.clothLight);
  rect(ctx, x + half - 2, top + 1, 2, 5, pal.clothDark);
  rect(ctx, x - half + 1, top + 2, half * 2 - 2, 1, pal.clothDark);
  // Gold belt and buckle.
  rect(ctx, x - half, top + 5, half * 2, 2, pal.leatherDark);
  rect(ctx, x - 1, top + 5, 3, 2, pal.trim);
  dot(ctx, x, top + 5, pal.trimDark);
  // Fauld: a short plate skirt over the hips, so the legs emerge from armour.
  poly(ctx, [
    { x: x - half, y: top + 6 },
    { x: x + half, y: top + 6 },
    { x: x + half - 1, y: top + 9 },
    { x: x - half + 1, y: top + 9 },
  ], pal.clothDark);
  rect(ctx, x - half + 1, top + 8, half * 2 - 2, 1, pal.trimDark);
  rect(ctx, x + half - 3, top + 7, 2, 2, pal.cloth);
}

/* ------------------------------------------------------------------ */
/* Views                                                               */
/* ------------------------------------------------------------------ */

function drawFront(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  leg(ctx, f, pal, f.legB, true);
  leg(ctx, f, pal, f.legA, false);

  torso(ctx, f, pal, false);

  // Shoulders before the arms so the gauntlets read on top.
  pauldron(ctx, f.cx - 6, f.chest.y - 3, pal, false);
  pauldron(ctx, f.cx + 6, f.chest.y - 3, pal, false);
  arm(ctx, f, pal, f.armB, true);
  arm(ctx, f, pal, f.armA, false);
}

function drawSide(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  // Far leg and arm first: a shade darker so the near limbs separate.
  leg(ctx, f, pal, f.legB, true);
  arm(ctx, f, pal, f.armB, true);

  torso(ctx, f, pal, true);
  pauldron(ctx, f.cx + 1, f.chest.y - 3, pal, false);

  leg(ctx, f, pal, f.legA, false);
  arm(ctx, f, pal, f.armA, false);
}

function drawBack(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  leg(ctx, f, pal, f.legB, true);
  leg(ctx, f, pal, f.legA, false);
  torso(ctx, f, pal, false);

  // Round shield strapped across the back.
  const x = f.cx;
  const y = f.chest.y;
  oval(ctx, x, y, 5, 4.6, pal.metalDark);
  oval(ctx, x, y, 4, 3.6, pal.clothDark);
  oval(ctx, x, y, 2.4, 2.2, pal.metal);
  rect(ctx, x - 1, y - 1, 2, 2, pal.trim);
  rect(ctx, x - 3, y - 3, 2, 1, pal.metalLight);

  pauldron(ctx, x - 6, f.chest.y - 3, pal, false);
  pauldron(ctx, x + 6, f.chest.y - 3, pal, false);
  arm(ctx, f, pal, f.armB, true);
  arm(ctx, f, pal, f.armA, false);
}

export function drawKnightBody(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  if (f.side) drawSide(ctx, f, pal);
  else if (f.back) drawBack(ctx, f, pal);
  else drawFront(ctx, f, pal);
}

/* ------------------------------------------------------------------ */
/* Head                                                                */
/* ------------------------------------------------------------------ */

function plume(ctx: CanvasRenderingContext2D, f: Skeleton): void {
  const h = f.head;
  if (f.side) {
    // Swept back over the crown.
    rect(ctx, h.x - 2, h.y - 6, 3, 2, PLUME);
    rect(ctx, h.x - 5, h.y - 7, 4, 2, PLUME);
    rect(ctx, h.x - 8, h.y - 6, 3, 2, PLUME);
    rect(ctx, h.x - 9, h.y - 5, 2, 2, PLUME_DARK);
    rect(ctx, h.x - 6, h.y - 7, 3, 1, PLUME_LIGHT);
    return;
  }
  rect(ctx, h.x - 1, h.y - 7, 4, 3, PLUME);
  rect(ctx, h.x, h.y - 9, 3, 2, PLUME);
  rect(ctx, h.x + 2, h.y - 10, 1, 1, PLUME);
  rect(ctx, h.x - 1, h.y - 6, 1, 2, PLUME_DARK);
  rect(ctx, h.x + 2, h.y - 8, 1, 2, PLUME_DARK);
  rect(ctx, h.x, h.y - 7, 2, 1, PLUME_LIGHT);
}

function helmFront(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const { head: h } = f;
  oval(ctx, h.x, h.y, 4.8, 4.2, pal.metalDark);
  oval(ctx, h.x, h.y - 0.3, 4.4, 3.8, pal.metal);
  rect(ctx, h.x - 4, h.y - 4, 3, 1, pal.metalLight);
  rect(ctx, h.x + 3, h.y - 3, 1, 5, pal.metalDark);
  // Gold brow band and the barred visor.
  rect(ctx, h.x - 5, h.y - 2, 10, 1, pal.trimDark);
  rect(ctx, h.x - 5, h.y - 1, 10, 3, pal.metalDark);
  for (const dx of [-4, -2, 0, 2, 3]) rect(ctx, h.x + dx, h.y - 1, 1, 3, INK);
  // Cheek guards and chin.
  rect(ctx, h.x - 4, h.y + 2, 1, 2, pal.metal);
  rect(ctx, h.x + 3, h.y + 2, 1, 2, pal.metal);
  rect(ctx, h.x - 4, h.y + 3, 8, 1, pal.metalDark);
  dot(ctx, h.x - 5, h.y - 3, pal.trim);
  dot(ctx, h.x + 5, h.y - 3, pal.trim);
}

function helmSide(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const { head: h } = f;
  oval(ctx, h.x, h.y, 4.8, 4.2, pal.metalDark);
  oval(ctx, h.x, h.y - 0.3, 4.4, 3.8, pal.metal);
  rect(ctx, h.x - 4, h.y - 4, 3, 1, pal.metalLight);
  rect(ctx, h.x - 4, h.y + 2, 3, 1, pal.metalDark);
  // Face plate, kept inside the dome so the profile stays a helmet and not a
  // beak sticking off the front of the head.
  rect(ctx, h.x + 1, h.y - 3, 4, 6, pal.metalDark);
  rect(ctx, h.x + 1, h.y - 3, 4, 1, pal.metal);
  rect(ctx, h.x + 2, h.y - 1, 2, 1, INK);
  rect(ctx, h.x + 2, h.y + 2, 2, 1, INK);
  rect(ctx, h.x + 2, h.y - 3, 1, 2, pal.trimDark);
  // Neck guard trailing back.
  rect(ctx, h.x - 4, h.y + 3, 4, 1, pal.metalDark);
  dot(ctx, h.x - 5, h.y + 2, pal.metal);
}

function helmBack(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const { head: h } = f;
  oval(ctx, h.x, h.y, 4.8, 4.2, pal.metalDark);
  oval(ctx, h.x, h.y - 0.3, 4.4, 3.8, pal.metal);
  rect(ctx, h.x - 4, h.y - 4, 3, 1, pal.metalLight);
  rect(ctx, h.x - 1, h.y - 4, 1, 7, pal.metalDark);
  // Gold band and neck guard across the base.
  rect(ctx, h.x - 5, h.y + 1, 10, 1, pal.trimDark);
  rect(ctx, h.x - 5, h.y + 2, 10, 2, pal.metal);
  rect(ctx, h.x - 5, h.y + 3, 10, 1, pal.metalDark);
  rect(ctx, h.x - 3, h.y + 4, 6, 1, pal.metalDark);
}

export function drawKnightHead(
  ctx: CanvasRenderingContext2D,
  f: Skeleton,
  pal: Palette,
  look: Look,
): void {
  if (look.hat === 0) {
    plume(ctx, f);
    if (f.side) helmSide(ctx, f, pal);
    else if (f.back) helmBack(ctx, f, pal);
    else helmFront(ctx, f, pal);
    return;
  }
  // Bare head under a cosmetic hat.
  skull(ctx, f, pal);
  hair(ctx, f, pal.hair, shade(pal.hair, 0.35), 'short');
  eyes(ctx, f, pal.void);
}
