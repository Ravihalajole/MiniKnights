/**
 * Rogue — a chubby hooded duelist: a cat-eared hood, a face scarf, a leather
 * harness, a short cape and two crossed daggers on the back. Keeps the player
 * colour on the tunic while the hood and leathers stay green and brown.
 */
import { shade, tint } from './palette';
import { bar, dot, oval, poly, rect } from './pixels';
import { boot, eyes, hair, hand, skull, type Skeleton } from './rig';
import type { Look, Palette } from './types';

const INK = 0x0b0e14;

function cloak(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const x = f.cx;
  const top = f.chest.y - 3;
  const c = shade(pal.cloth, f.back ? 0.32 : 0.42);
  const fold = shade(c, 0.32);
  if (f.side) {
    poly(ctx, [
      { x: x - 1, y: top + 1 },
      { x: x + 4, y: top + 2 },
      { x: x + 4, y: top + 10 },
      { x: x - 3 - f.cape * 2, y: top + 12 },
      { x: x - 9 - f.cape * 4, y: top + 7 },
      { x: x - 6 - f.cape * 2, y: top + 3 },
    ], c);
    rect(ctx, x - 5 - f.cape * 2, top + 6, 2, 4, fold);
    return;
  }
  const spread = f.back ? 10 : 8;
  poly(ctx, [
    { x: x - spread, y: top + 2 },
    { x: x - 5, y: top + 2 },
    { x: x - 4, y: top + 11 },
    { x: x, y: top + 13 },
    { x: x + 4, y: top + 11 },
    { x: x + 5, y: top + 2 },
    { x: x + spread, y: top + 2 },
    { x: x + 6, y: top + 9 },
    { x: x, y: top + 10 },
    { x: x - 6, y: top + 9 },
  ], c);
  rect(ctx, x - 1, top + 3, 1, 7, fold);
}

function blades(ctx: CanvasRenderingContext2D, f: Skeleton): void {
  if (!f.back) return;
  const x = f.cx;
  const y = f.chest.y;
  bar(ctx, x - 6, y - 2, x + 4, y + 8, 2, 0xc9d6de);
  bar(ctx, x + 5, y - 2, x - 5, y + 8, 2, 0xc9d6de);
  bar(ctx, x - 7, y - 3, x - 5, y - 1, 2, 0x7a4b2a);
  bar(ctx, x + 6, y - 3, x + 4, y - 1, 2, 0x7a4b2a);
  dot(ctx, x - 7, y - 4, 0xf2c14e);
  dot(ctx, x + 6, y - 4, 0xf2c14e);
}

function torso(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette, narrow: boolean): void {
  const x = f.cx;
  const cy = f.chest.y + 3;
  const half = narrow ? 8 : 9;
  const base = pal.cloth;
  // Rounded tunic with a lit left edge and a shadowed flank.
  oval(ctx, x, cy, half + 1, 7, base);
  oval(ctx, x + 2, cy + 1, half - 2, 5, shade(base, 0.15));
  rect(ctx, x - 5, cy - 5, 5, 1, tint(base, 0.28));
  // Leather harness: one diagonal strap and a belt.
  bar(ctx, x - half + 2, cy - 4, x + half - 2, cy + 4, 2, pal.leatherDark);
  rect(ctx, x - half, cy + 4, half * 2, 2, pal.leatherDark);
  rect(ctx, x - 1, cy + 4, 3, 2, pal.trim);
  dot(ctx, x - half + 1, cy + 2, pal.leatherLight);
  rect(ctx, x + half - 4, cy - 1, 2, 2, pal.leather);
}

function frontBack(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  cloak(ctx, f, pal);
  for (const [leg, far] of [[f.legB, true], [f.legA, false]] as const) {
    const col = far ? shade(pal.cloth, 0.3) : pal.cloth;
    bar(ctx, leg.a.x, leg.a.y - 2, leg.b.x, leg.b.y, 7, INK);
    bar(ctx, leg.b.x, leg.b.y, leg.c.x, leg.c.y, 7, INK);
    bar(ctx, leg.a.x, leg.a.y - 2, leg.b.x, leg.b.y, 5, col);
    bar(ctx, leg.b.x, leg.b.y, leg.c.x, leg.c.y, 5, col);
    boot(ctx, leg.c.x, leg.c.y, far ? pal.boot : pal.leatherDark, pal.boot, f.side, far);
  }
  torso(ctx, f, pal, false);
  for (const [arm, far] of [[f.armB, true], [f.armA, false]] as const) {
    const col = far ? shade(pal.cloth, 0.3) : pal.cloth;
    bar(ctx, arm.a.x, arm.a.y, arm.b.x, arm.b.y, 7, INK);
    bar(ctx, arm.b.x, arm.b.y, arm.c.x, arm.c.y, 7, INK);
    bar(ctx, arm.a.x, arm.a.y, arm.b.x, arm.b.y, 5, col);
    bar(ctx, arm.b.x, arm.b.y, arm.c.x, arm.c.y, 5, col);
    hand(ctx, arm.c.x, arm.c.y + 1, far ? pal.leatherDark : pal.leather, pal.leatherDark, pal.leatherLight);
  }
  if (f.back) blades(ctx, f);
}

function side(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  cloak(ctx, f, pal);
  for (const [leg, far] of [[f.legB, true], [f.legA, false]] as const) {
    const col = far ? shade(pal.cloth, 0.32) : pal.cloth;
    bar(ctx, leg.a.x, leg.a.y - 2, leg.b.x, leg.b.y, 7, INK);
    bar(ctx, leg.b.x, leg.b.y, leg.c.x, leg.c.y, 7, INK);
    bar(ctx, leg.a.x, leg.a.y - 2, leg.b.x, leg.b.y, 5, col);
    bar(ctx, leg.b.x, leg.b.y, leg.c.x, leg.c.y, 5, col);
    boot(ctx, leg.c.x, leg.c.y, far ? pal.boot : pal.leatherDark, pal.boot, true, far);
  }
  torso(ctx, f, pal, true);
  const arm = f.armA;
  bar(ctx, arm.a.x, arm.a.y, arm.b.x, arm.b.y, 7, INK);
  bar(ctx, arm.b.x, arm.b.y, arm.c.x, arm.c.y, 7, INK);
  bar(ctx, arm.a.x, arm.a.y, arm.b.x, arm.b.y, 5, pal.cloth);
  bar(ctx, arm.b.x, arm.b.y, arm.c.x, arm.c.y, 5, pal.cloth);
  hand(ctx, arm.c.x, arm.c.y + 1, pal.leather, pal.leatherDark, pal.leatherLight);
}

export function drawRogueBody(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  if (f.side) side(ctx, f, pal);
  else frontBack(ctx, f, pal);
}

/* ------------------------------------------------------------------ */
/* Head                                                                */
/* ------------------------------------------------------------------ */

function ears(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const h = f.head;
  const ear = shade(pal.cloth, 0.08);
  const inner = shade(pal.cloth, 0.4);
  if (f.side) {
    // Both ears show in profile: one in front, one peeking behind.
    poly(ctx, [
      { x: h.x - 7, y: h.y - 5 },
      { x: h.x - 3, y: h.y - 5 },
      { x: h.x - 8, y: h.y - 11 },
    ], shade(ear, 0.35));
    poly(ctx, [
      { x: h.x + 1, y: h.y - 6 },
      { x: h.x + 5, y: h.y - 6 },
      { x: h.x + 3, y: h.y - 12 },
    ], ear);
    dot(ctx, h.x + 3, h.y - 8, inner);
    return;
  }
  for (const s of [-1, 1]) {
    const bx = h.x + s * 5;
    poly(ctx, [
      { x: bx - 3, y: h.y - 5 },
      { x: bx + 2, y: h.y - 5 },
      { x: bx + s, y: h.y - 12 },
    ], ear);
    dot(ctx, bx, h.y - 7, inner);
    dot(ctx, bx, h.y - 8, inner);
  }
}

function hood(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const h = f.head;
  const x = h.x;
  const y = h.y;
  const base = pal.cloth;
  // Hood shell behind the face.
  oval(ctx, x, y - 1, 8.6, 8.2, shade(base, 0.22));
  oval(ctx, x, y - 2, 8, 7.6, base);
  rect(ctx, x - 8, y - 3, 2, 7, shade(base, 0.35));
  rect(ctx, x + 7, y - 3, 2, 7, shade(base, 0.35));
  if (f.back) {
    rect(ctx, x - 1, y - 7, 2, 13, shade(base, 0.3));
    rect(ctx, x - 5, y + 4, 10, 2, shade(base, 0.3));
    return;
  }
  // Face opening: a big chubby face with a scarf over the chin.
  if (f.side) {
    oval(ctx, x + 2, y + 1, 5.5, 5.6, pal.skin);
    rect(ctx, x - 2, y - 6, 6, 2, base);
    rect(ctx, x + 7, y - 2, 1, 4, shade(base, 0.3));
    rect(ctx, x - 1, y + 4, 6, 3, shade(base, 0.42));
    rect(ctx, x + 5, y + 4, 2, 3, shade(base, 0.3));
    return;
  }
  oval(ctx, x, y + 1, 6.5, 6.2, pal.skin);
  oval(ctx, x, y + 4, 5, 3, pal.skin);
  rect(ctx, x - 6, y - 6, 12, 2, base);
  rect(ctx, x - 7, y - 3, 2, 6, shade(base, 0.3));
  rect(ctx, x + 6, y - 3, 2, 6, shade(base, 0.3));
  // Scarf across the mouth.
  rect(ctx, x - 5, y + 4, 11, 3, shade(base, 0.42));
  rect(ctx, x - 5, y + 4, 9, 1, shade(base, 0.3));
  dot(ctx, x + 5, y + 5, pal.trim);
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
    eyes(ctx, f, pal.void, pal.glow);
    return;
  }
  skull(ctx, f, pal);
  hair(ctx, f, pal.hair, shade(pal.hair, 0.3), 'wild');
  eyes(ctx, f, pal.void);
}

