/**
 * Rogue — a lean hooded duelist with cat ears on the hood, a face scarf,
 * strapped leathers and two crossed daggers on the back.
 */
import { shade } from './palette';
import { bar, dot, limb, oval, poly, rect } from './pixels';
import { boot, eyes, hair, skull, type Skeleton } from './rig';
import type { Look, Palette } from './types';

const INK = 0x0b0e14;

function cloak(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const x = f.cx;
  const top = f.chest.y - 2;
  const c = shade(pal.cloth, f.back ? 0.3 : 0.45);
  const fold = shade(c, 0.3);
  if (f.side) {
    poly(ctx, [
      { x: x - 2, y: top + 1 },
      { x: x + 2, y: top + 2 },
      { x: x + 2, y: 24 },
      { x: x - 4 - f.cape * 2, y: 26 },
      { x: x - 8 - f.cape * 4, y: 22 },
      { x: x - 5 - f.cape * 2, y: 17 },
    ], c);
    rect(ctx, x - 6 - f.cape * 2, 20, 2, 4, fold);
    return;
  }
  const spread = f.back ? 7 : 6;
  poly(ctx, [
    { x: x - spread, y: top + 4 },
    { x: x - 4, y: top + 4 },
    { x: x - 3, y: 23 },
    { x: x, y: 25 },
    { x: x + 3, y: 23 },
    { x: x + 4, y: top + 4 },
    { x: x + spread, y: top + 4 },
    { x: x + 5, y: 21 },
    { x: x, y: 22 },
    { x: x - 5, y: 21 },
  ], c);
  rect(ctx, x - 1, top + 5, 1, 8, fold);
}

function blades(ctx: CanvasRenderingContext2D, f: Skeleton): void {
  if (!f.back) return;
  const x = f.cx;
  const y = f.chest.y;
  // Two blades crossed low on the back, handles by the shoulders.
  bar(ctx, x - 5, y - 1, x + 3, y + 7, 2, 0xc9d6de);
  bar(ctx, x + 4, y - 1, x - 4, y + 7, 2, 0xc9d6de);
  bar(ctx, x - 6, y - 2, x - 4, y, 2, 0x7a4b2a);
  bar(ctx, x + 5, y - 2, x + 3, y, 2, 0x7a4b2a);
  dot(ctx, x - 6, y - 3, 0xf2c14e);
  dot(ctx, x + 5, y - 3, 0xf2c14e);
}

function torso(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette, narrow: boolean): void {
  const x = f.cx;
  const top = f.chest.y - 2;
  const half = narrow ? 4 : 5;
  poly(ctx, [
    { x: x - half, y: top },
    { x: x + half, y: top },
    { x: x + half - 1, y: top + 7 },
    { x: x - half + 1, y: top + 7 },
  ], pal.cloth);
  rect(ctx, x - half, top, 2, 6, pal.clothLight);
  rect(ctx, x + half - 2, top + 1, 2, 6, pal.clothDark);
  // Leather harness and belt.
  rect(ctx, x - half, top + 5, half * 2, 2, pal.leatherDark);
  rect(ctx, x - half, top + 5, half * 2, 1, pal.leather);
  dot(ctx, x - 2, top + 5, pal.trim);
  rect(ctx, x - 1, top + 1, 1, 4, pal.leatherDark);
  rect(ctx, x + 1, top + 2, 2, 2, pal.leather);
}

function drawFront(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  cloak(ctx, f, pal);
  for (const [leg, far] of [[f.legB, true], [f.legA, false]] as const) {
    limb(ctx, leg.a, leg.b, leg.c, 3, far ? pal.clothDark : pal.cloth, shade(far ? pal.clothDark : pal.cloth, 0.4));
    boot(ctx, leg.c.x, leg.c.y, far ? pal.leatherDark : pal.leather, INK, f.side);
  }
  torso(ctx, f, pal, false);
  for (const [arm, far] of [[f.armB, true], [f.armA, false]] as const) {
    limb(ctx, arm.a, arm.b, arm.c, 2, far ? pal.clothDark : pal.cloth, shade(far ? pal.clothDark : pal.cloth, 0.45));
    rect(ctx, arm.c.x - 1, arm.c.y - 1, 3, 3, far ? pal.leatherDark : pal.leather);
  }
}

function drawSide(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  cloak(ctx, f, pal);
  limb(ctx, f.legB.a, f.legB.b, f.legB.c, 3, pal.clothDark, shade(pal.clothDark, 0.35));
  boot(ctx, f.legB.c.x, f.legB.c.y, pal.leatherDark, INK, true);
  limb(ctx, f.legA.a, f.legA.b, f.legA.c, 3, pal.cloth, shade(pal.cloth, 0.4));
  boot(ctx, f.legA.c.x, f.legA.c.y, pal.leather, INK, true);

  torso(ctx, f, pal, true);
  limb(ctx, f.armA.a, f.armA.b, f.armA.c, 2, pal.cloth, shade(pal.cloth, 0.45));
  rect(ctx, f.armA.c.x - 1, f.armA.c.y - 1, 3, 3, pal.leather);
}

function drawBack(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  cloak(ctx, f, pal);
  for (const [leg, far] of [[f.legB, true], [f.legA, false]] as const) {
    limb(ctx, leg.a, leg.b, leg.c, 3, far ? pal.clothDark : pal.cloth, shade(far ? pal.clothDark : pal.cloth, 0.4));
    boot(ctx, leg.c.x, leg.c.y, far ? pal.leatherDark : pal.leather, INK, f.side);
  }
  blades(ctx, f);
}

export function drawRogueBody(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  if (f.side) drawSide(ctx, f, pal);
  else if (f.back) drawBack(ctx, f, pal);
  else drawFront(ctx, f, pal);
}

/* ------------------------------------------------------------------ */
/* Head                                                                */
/* ------------------------------------------------------------------ */

function ears(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const h = f.head;
  const ear = shade(pal.cloth, 0.15);
  const inner = shade(pal.clothDark, 0.2);
  if (f.side) {
    // Profile shows both ears: the far one sits behind and a little lower so
    // the hood reads as a cat hood instead of a single horn.
    poly(ctx, [
      { x: h.x - 5, y: h.y - 4 },
      { x: h.x - 2, y: h.y - 4 },
      { x: h.x - 5, y: h.y - 6 },
    ], shade(ear, 0.55));
    poly(ctx, [
      { x: h.x - 1, y: h.y - 4 },
      { x: h.x + 2, y: h.y - 4 },
      { x: h.x + 1, y: h.y - 7 },
    ], ear);
    dot(ctx, h.x + 1, h.y - 5, inner);
    return;
  }
  for (const s of [-1, 1]) {
    const bx = h.x + s * 4;
    poly(ctx, [
      { x: bx - 2, y: h.y - 4 },
      { x: bx + 1, y: h.y - 4 },
      { x: bx + (s > 0 ? 1 : -1), y: h.y - 7 },
    ], ear);
    dot(ctx, bx, h.y - 5, inner);
  }
}

function hood(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const h = f.head;
  const x = h.x;
  const y = h.y;
  // Hood shell.
  oval(ctx, x, y + 0.5, 5.0, 4.6, pal.cloth);
  rect(ctx, x - 5, y, 1, 5, pal.clothDark);
  rect(ctx, x + 4, y, 1, 5, pal.clothDark);
  rect(ctx, x - 4, y - 4, 3, 1, pal.clothLight);
  if (f.back) {
    rect(ctx, x - 1, y - 3, 2, 9, pal.clothDark);
    return;
  }
  // Face opening.
  if (f.side) {
    // Brow shadow, then a face with a nose breaking the profile.
    rect(ctx, x - 1, y - 3, 5, 1, pal.clothDark);
    rect(ctx, x, y - 2, 4, 6, pal.skin);
    rect(ctx, x + 4, y, 1, 2, pal.skin);
    dot(ctx, x + 4, y + 2, pal.skinDark);
    // Scarf over the chin and throat.
    rect(ctx, x, y + 3, 4, 2, pal.clothDark);
    rect(ctx, x + 4, y + 3, 1, 2, pal.skinDark);
    return;
  }
  oval(ctx, x, y + 0.5, 4.2, 3.8, pal.skin);
  rect(ctx, x - 3, y - 3, 6, 1, pal.skinDark);
  rect(ctx, x - 4, y + 3, 8, 2, pal.clothDark);
}

export function drawRogueHead(
  ctx: CanvasRenderingContext2D,
  f: Skeleton,
  pal: Palette,
  look: Look,
): void {
  if (look.hat === 0) {
    ears(ctx, f, pal);
    hood(ctx, f, pal);
    eyes(ctx, f, pal.void);
    return;
  }
  // A cosmetic hat replaces the hood: show the head underneath.
  skull(ctx, f, pal);
  hair(ctx, f, pal.hair, shade(pal.hair, 0.3), 'short');
  eyes(ctx, f, pal.void);
}
