/**
 * Engineer — an orange padded suit, a full-face visor with glowing goggles and
 * a heavy field backpack. Identity reads from the goggles and the pack even
 * when the suit colour is changed.
 */
import { shade } from './palette';
import { dot, limb, oval, poly, rect } from './pixels';
import { boot, eyes, hair, skull, type Skeleton } from './rig';
import type { Look, Palette } from './types';

const INK = 0x0b0e14;
const LENS = 0x8ff0ff;

function backpack(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const x = f.cx;
  const y = f.chest.y - 3;
  const pack = shade(pal.leather, 0.15);
  const dark = pal.leatherDark;
  if (f.side) {
    rect(ctx, x - 8, y + 1, 5, 8, dark);
    rect(ctx, x - 7, y + 2, 4, 6, pack);
    rect(ctx, x - 7, y + 2, 4, 1, pal.leatherLight);
    rect(ctx, x - 6, y, 2, 2, pal.metal);
    rect(ctx, x - 6, y - 1, 2, 1, pal.metalLight);
    rect(ctx, x - 8, y + 5, 1, 4, pal.metalDark);
    return;
  }
  if (f.back) {
    rect(ctx, x - 5, y + 1, 10, 9, dark);
    rect(ctx, x - 4, y + 2, 8, 7, pack);
    rect(ctx, x - 4, y + 2, 8, 1, pal.leatherLight);
    rect(ctx, x - 5, y + 3, 1, 2, pal.metal);
    rect(ctx, x + 4, y + 3, 1, 2, pal.metal);
    rect(ctx, x - 2, y + 3, 4, 2, pal.metalDark);
    rect(ctx, x - 1, y + 3, 2, 1, LENS);
    rect(ctx, x - 3, y + 6, 6, 1, dark);
    dot(ctx, x - 2, y + 5, pal.trim);
    dot(ctx, x + 2, y + 5, pal.trim);
    return;
  }
  // Front: only the shoulder straps show.
  rect(ctx, x - 4, y + 1, 2, 7, dark);
  rect(ctx, x + 3, y + 1, 2, 7, dark);
  rect(ctx, x - 4, y + 1, 1, 7, pack);
  rect(ctx, x + 3, y + 1, 1, 7, pack);
}

function torso(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const x = f.cx;
  const top = f.chest.y - 2;
  const half = f.side ? 4 : 5;
  poly(ctx, [
    { x: x - half, y: top },
    { x: x + half, y: top },
    { x: x + half, y: top + 7 },
    { x: x - half, y: top + 7 },
  ], pal.cloth);
  rect(ctx, x - half, top, 2, 7, pal.clothLight);
  rect(ctx, x + half - 2, top + 1, 2, 6, pal.clothDark);
  // Steel chest plate and belt.
  rect(ctx, x - half + 1, top + 1, half * 2 - 2, 1, pal.metal);
  rect(ctx, x - half, top + 5, half * 2, 2, pal.leatherDark);
  rect(ctx, x - 1, top + 5, 2, 2, pal.trim);
  dot(ctx, x, top + 2, pal.metalLight);
  // Padded coat skirt over the hips.
  rect(ctx, x - half, top + 7, half * 2, 2, pal.clothDark);
  rect(ctx, x - half, top + 8, half * 2, 1, shade(pal.cloth, 0.5));
  dot(ctx, x - 3, top + 7, pal.clothLight);
  dot(ctx, x + 2, top + 7, pal.clothLight);
}

function drawFront(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  for (const [leg, far] of [[f.legB, true], [f.legA, false]] as const) {
    limb(ctx, leg.a, leg.b, leg.c, 3, far ? pal.clothDark : pal.cloth, shade(far ? pal.clothDark : pal.cloth, 0.45));
    boot(ctx, leg.c.x, leg.c.y, far ? pal.leatherDark : pal.leather, INK, false);
  }
  backpack(ctx, f, pal);
  torso(ctx, f, pal);
  for (const [arm, far] of [[f.armB, true], [f.armA, false]] as const) {
    limb(ctx, arm.a, arm.b, arm.c, 2, far ? pal.clothDark : pal.cloth, shade(far ? pal.clothDark : pal.cloth, 0.45));
    rect(ctx, arm.c.x - 1, arm.c.y - 1, 3, 3, far ? pal.leatherDark : pal.leather);
    dot(ctx, arm.c.x - 1, arm.c.y - 1, pal.leatherLight);
  }
}

function drawSide(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  backpack(ctx, f, pal);
  limb(ctx, f.legB.a, f.legB.b, f.legB.c, 3, pal.clothDark, shade(pal.clothDark, 0.4));
  boot(ctx, f.legB.c.x, f.legB.c.y, pal.leatherDark, INK, true);
  limb(ctx, f.legA.a, f.legA.b, f.legA.c, 3, pal.cloth, shade(pal.cloth, 0.45));
  boot(ctx, f.legA.c.x, f.legA.c.y, pal.leather, INK, true);
  torso(ctx, f, pal);
  limb(ctx, f.armA.a, f.armA.b, f.armA.c, 2, pal.cloth, shade(pal.cloth, 0.45));
  rect(ctx, f.armA.c.x - 1, f.armA.c.y - 1, 3, 3, pal.leather);
  dot(ctx, f.armA.c.x - 1, f.armA.c.y - 1, pal.leatherLight);
}

function drawBack(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  for (const [leg, far] of [[f.legB, true], [f.legA, false]] as const) {
    limb(ctx, leg.a, leg.b, leg.c, 3, far ? pal.clothDark : pal.cloth, shade(far ? pal.clothDark : pal.cloth, 0.45));
    boot(ctx, leg.c.x, leg.c.y, far ? pal.leatherDark : pal.leather, INK, false);
  }
  torso(ctx, f, pal);
  backpack(ctx, f, pal);
  for (const [arm, far] of [[f.armB, true], [f.armA, false]] as const) {
    limb(ctx, arm.a, arm.b, arm.c, 2, far ? pal.clothDark : pal.cloth, shade(far ? pal.clothDark : pal.cloth, 0.45));
    rect(ctx, arm.c.x - 1, arm.c.y - 1, 3, 3, far ? pal.leatherDark : pal.leather);
  }
}

export function drawEngineerBody(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  if (f.side) drawSide(ctx, f, pal);
  else if (f.back) drawBack(ctx, f, pal);
  else drawFront(ctx, f, pal);
}

/* ------------------------------------------------------------------ */
/* Head                                                                */
/* ------------------------------------------------------------------ */

function visorFront(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const h = f.head;
  // Padded hood with a rounded steel face box inside it.
  oval(ctx, h.x, h.y, 4.9, 4.5, pal.clothDark);
  rect(ctx, h.x - 4, h.y - 3, 9, 7, pal.metalDark);
  rect(ctx, h.x - 3, h.y - 4, 7, 1, pal.metal);
  rect(ctx, h.x - 4, h.y - 3, 9, 1, pal.metal);
  rect(ctx, h.x - 4, h.y + 3, 9, 1, pal.metalDark);
  // Goggle band.
  rect(ctx, h.x - 4, h.y - 1, 9, 2, INK);
  rect(ctx, h.x - 3, h.y - 1, 3, 2, LENS);
  rect(ctx, h.x + 2, h.y - 1, 3, 2, LENS);
  dot(ctx, h.x - 3, h.y - 1, 0xffffff);
  dot(ctx, h.x + 2, h.y - 1, 0xffffff);
  // Orange trim and a chin vent.
  rect(ctx, h.x - 4, h.y + 2, 9, 1, pal.cloth);
  rect(ctx, h.x - 2, h.y + 3, 4, 1, pal.metal);
  dot(ctx, h.x - 4, h.y - 3, pal.trim);
  dot(ctx, h.x + 4, h.y - 3, pal.trim);
}

function visorSide(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const h = f.head;
  oval(ctx, h.x, h.y, 4.9, 4.5, pal.clothDark);
  rect(ctx, h.x - 4, h.y - 4, 3, 2, pal.clothLight);
  // Face plate tucked into the front of the hood.
  rect(ctx, h.x + 1, h.y - 3, 4, 7, pal.metalDark);
  rect(ctx, h.x + 1, h.y - 3, 4, 1, pal.metal);
  rect(ctx, h.x + 4, h.y - 2, 1, 5, pal.metalLight);
  rect(ctx, h.x + 1, h.y - 1, 4, 2, INK);
  rect(ctx, h.x + 2, h.y - 1, 2, 2, LENS);
  dot(ctx, h.x + 2, h.y - 1, 0xffffff);
  rect(ctx, h.x + 1, h.y + 3, 4, 1, pal.cloth);
}

function visorBack(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const h = f.head;
  oval(ctx, h.x, h.y, 4.9, 4.5, pal.clothDark);
  rect(ctx, h.x - 5, h.y - 4, 10, 9, pal.metalDark);
  rect(ctx, h.x - 5, h.y - 4, 10, 1, pal.metal);
  rect(ctx, h.x - 1, h.y - 4, 2, 8, pal.metal);
  rect(ctx, h.x - 4, h.y + 3, 8, 2, pal.cloth);
  dot(ctx, h.x, h.y - 2, pal.trim);
}

export function drawEngineerHead(
  ctx: CanvasRenderingContext2D,
  f: Skeleton,
  pal: Palette,
  look: Look,
): void {
  if (look.hat === 0) {
    if (f.side) visorSide(ctx, f, pal);
    else if (f.back) visorBack(ctx, f, pal);
    else visorFront(ctx, f, pal);
    return;
  }
  skull(ctx, f, pal);
  hair(ctx, f, pal.hair, shade(pal.hair, 0.3), 'short');
  eyes(ctx, f, pal.void);
}
