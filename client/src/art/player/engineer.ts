/**
 * Engineer — a chubby field mechanic: an orange padded suit, a steel visor
 * with glowing goggles, heavy gloves, a tool belt and a backpack with a lit
 * pressure gauge on the back.
 */
import { shade, tint } from './palette';
import { bar, disc, dot, oval, rect } from './pixels';
import { boot, eyes, hair, hand, skull, type Skeleton } from './rig';
import type { Look, Palette } from './types';

const INK = 0x0b0e14;
const LENS = 0x8ff0ff;
const GAUGE = 0x7dff9a;

function backpack(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const x = f.cx;
  const top = f.chest.y - 4;
  const pack = pal.leather;
  const dark = pal.leatherDark;
  if (f.side) {
    // A bulky pack behind the shoulders, with a steel tank and a gauge.
    rect(ctx, x - 13, top + 1, 8, 13, dark);
    rect(ctx, x - 12, top + 2, 6, 11, pack);
    rect(ctx, x - 12, top + 2, 6, 1, pal.leatherLight);
    rect(ctx, x - 11, top + 4, 4, 6, pal.metal);
    rect(ctx, x - 11, top + 3, 4, 1, pal.metalLight);
    dot(ctx, x - 10, top + 5, pal.metalDark);
    disc(ctx, x - 8, top + 11, 2, pal.metalDark);
    dot(ctx, x - 8, top + 11, GAUGE);
    rect(ctx, x - 13, top + 8, 1, 4, pal.metalDark);
    return;
  }
  if (f.back) {
    rect(ctx, x - 7, top + 1, 14, 12, dark);
    rect(ctx, x - 6, top + 2, 12, 10, pack);
    rect(ctx, x - 6, top + 2, 12, 1, pal.leatherLight);
    rect(ctx, x - 5, top + 4, 5, 6, pal.metal);
    rect(ctx, x - 5, top + 4, 5, 1, pal.metalLight);
    rect(ctx, x + 1, top + 4, 4, 6, pal.metalDark);
    disc(ctx, x + 3, top + 7, 2, pal.metalLight);
    dot(ctx, x + 3, top + 7, GAUGE);
    rect(ctx, x - 6, top + 9, 12, 1, dark);
    dot(ctx, x - 4, top + 10, pal.trim);
    dot(ctx, x + 4, top + 10, pal.trim);
    return;
  }
  // Front: only the shoulder straps show.
  rect(ctx, x - 7, top + 2, 3, 9, dark);
  rect(ctx, x + 5, top + 2, 3, 9, dark);
  rect(ctx, x - 7, top + 2, 2, 9, pack);
  rect(ctx, x + 5, top + 2, 2, 9, pack);
}

function torso(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const x = f.cx;
  const cy = f.chest.y + 3;
  const base = pal.cloth;
  oval(ctx, x, cy, 10, 7, base);
  oval(ctx, x + 2, cy + 1, 7, 5, shade(base, 0.14));
  rect(ctx, x - 5, cy - 5, 5, 1, tint(base, 0.3));
  // Steel chest rig and tool belt.
  rect(ctx, x - 5, cy - 6, 11, 2, pal.metalDark);
  rect(ctx, x - 4, cy - 6, 9, 1, pal.metal);
  rect(ctx, x - 9, cy + 4, 18, 2, pal.leatherDark);
  rect(ctx, x - 1, cy + 4, 4, 2, pal.trim);
  dot(ctx, x, cy + 4, pal.trimDark);
  rect(ctx, x + 4, cy + 2, 3, 2, pal.metalDark);
  dot(ctx, x + 5, cy + 2, pal.metalLight);
  // A small wrench tucked in the belt.
  rect(ctx, x - 7, cy + 1, 2, 4, pal.metal);
  dot(ctx, x - 7, cy, pal.metal);
  dot(ctx, x - 6, cy, pal.metal);
}

function limbs(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  for (const [leg, far] of [[f.legB, true], [f.legA, false]] as const) {
    const col = far ? shade(pal.cloth, 0.3) : pal.cloth;
    bar(ctx, leg.a.x, leg.a.y - 2, leg.b.x, leg.b.y, 7, INK);
    bar(ctx, leg.b.x, leg.b.y, leg.c.x, leg.c.y, 7, INK);
    bar(ctx, leg.a.x, leg.a.y - 2, leg.b.x, leg.b.y, 5, col);
    bar(ctx, leg.b.x, leg.b.y, leg.c.x, leg.c.y, 5, col);
    boot(ctx, leg.c.x, leg.c.y, far ? pal.boot : pal.leather, pal.boot, f.side, far);
  }
  for (const [arm, far] of [[f.armB, true], [f.armA, false]] as const) {
    const col = far ? shade(pal.cloth, 0.3) : pal.cloth;
    bar(ctx, arm.a.x, arm.a.y, arm.b.x, arm.b.y, 8, INK);
    bar(ctx, arm.b.x, arm.b.y, arm.c.x, arm.c.y, 8, INK);
    bar(ctx, arm.a.x, arm.a.y, arm.b.x, arm.b.y, 6, col);
    bar(ctx, arm.b.x, arm.b.y, arm.c.x, arm.c.y, 6, col);
    hand(ctx, arm.c.x, arm.c.y + 1, far ? pal.leatherDark : pal.leather, pal.leatherDark, pal.leatherLight);
  }
}

export function drawEngineerBody(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  if (!f.back) backpack(ctx, f, pal);
  limbs(ctx, f, pal);
  torso(ctx, f, pal);
  if (f.back) backpack(ctx, f, pal);
}

/* ------------------------------------------------------------------ */
/* Head                                                                */
/* ------------------------------------------------------------------ */

function visor(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const h = f.head;
  const x = h.x;
  const y = h.y;
  // Padded hood plus a rounded steel face box.
  disc(ctx, x, y, 8, pal.cloth);
  rect(ctx, x - 4, y - 7, 8, 1, tint(pal.cloth, 0.3));
  rect(ctx, x - 8, y - 2, 2, 6, shade(pal.cloth, 0.3));
  rect(ctx, x + 6, y - 2, 2, 6, shade(pal.cloth, 0.3));
  if (f.back) {
    rect(ctx, x - 5, y - 4, 10, 9, pal.metalDark);
    rect(ctx, x - 5, y - 4, 10, 1, pal.metal);
    rect(ctx, x - 1, y - 4, 2, 8, pal.metal);
    rect(ctx, x - 4, y + 3, 8, 2, pal.cloth);
    dot(ctx, x, y - 2, pal.trim);
    return;
  }
  if (f.side) {
    // Face plate tucked into the front of the hood.
    rect(ctx, x + 1, y - 4, 7, 9, pal.metalDark);
    rect(ctx, x + 2, y - 4, 6, 8, pal.metal);
    rect(ctx, x + 2, y - 4, 5, 1, pal.metalLight);
    rect(ctx, x + 2, y, 5, 3, INK);
    rect(ctx, x + 3, y, 3, 3, LENS);
    dot(ctx, x + 3, y, 0xffffff);
    rect(ctx, x + 2, y + 4, 5, 1, pal.cloth);
    dot(ctx, x + 7, y - 2, pal.trim);
    return;
  }
  // Front: steel box with two big goggles.
  rect(ctx, x - 6, y - 4, 13, 9, pal.metalDark);
  rect(ctx, x - 5, y - 4, 11, 8, pal.metal);
  rect(ctx, x - 5, y - 4, 9, 1, pal.metalLight);
  rect(ctx, x - 6, y - 1, 13, 3, INK);
  for (const s of [-1, 1]) {
    const gx = x + (s < 0 ? -5 : 2);
    rect(ctx, gx, y - 1, 4, 3, pal.metalDark);
    rect(ctx, gx + 1, y - 1, 2, 2, LENS);
    dot(ctx, gx + 1, y - 1, 0xffffff);
  }
  rect(ctx, x - 4, y + 3, 9, 1, pal.cloth);
  rect(ctx, x - 2, y + 4, 5, 1, pal.metal);
  dot(ctx, x - 5, y - 3, pal.trim);
  dot(ctx, x + 5, y - 3, pal.trim);
}

export function drawEngineerHead(
  ctx: CanvasRenderingContext2D,
  f: Skeleton,
  pal: Palette,
  look: Look,
): void {
  if (look.hat === 0) {
    visor(ctx, f, pal);
    return;
  }
  skull(ctx, f, pal);
  hair(ctx, f, pal.hair, shade(pal.hair, 0.3), 'short');
  eyes(ctx, f, pal.void);
}

