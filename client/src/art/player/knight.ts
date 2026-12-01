/**
 * Knight — a chubby plumed trooper drawn from the supplied reference sheet:
 * a huge round blue great helm with a five-barred visor and a red crest, wide
 * steel pauldrons, a short tunic with a leather belt, flared tassets and
 * armoured boots.
 *
 * The reference is a painted render; at 48 px its soft shading turns to mush,
 * so the same design is rebuilt from whole pixels and keeps every hard edge.
 * Cloth takes the player colour, steel and leather stay fixed materials.
 */
import { drawKnightHelm } from './knight-helm';
import { shade, tint } from './palette';
import { bar, dot, rect, rowShape, run, type Row } from './pixels';
import { eyes, hair, skull, type Skeleton } from './rig';
import type { Look, Palette } from './types';

const INK = 0x0b0e14;

/* ------------------------------------------------------------------ */
/* Torso                                                               */
/* ------------------------------------------------------------------ */

/** Tunic silhouette as offsets from the centre, relative to the chest top. */
const TUNIC: readonly Row[] = [
  [0, -7, 6],
  [1, -8, 7],
  [2, -9, 8],
  [3, -9, 8],
  [4, -9, 8],
  [5, -9, 8],
  [6, -9, 8],
  [7, -9, 8],
  [8, -9, 8],
  [9, -9, 8],
  [10, -8, 7],
  [11, -7, 6],
];

/** Belt, tassets and knee plates under the tunic. */
function skirt(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette, top: number): void {
  const base = pal.cloth;
  const cx = f.side ? f.cx + 1 : f.cx;
  const belt = f.side ? 6 : 9;
  const by = top + 12;
  run(ctx, by, cx - belt, cx + belt - 1, pal.leatherDark);
  run(ctx, by + 1, cx - belt + 1, cx + belt - 2, pal.leather);
  run(ctx, by, cx - 2, cx + 1, pal.trimDark);
  run(ctx, by, cx - 1, cx, pal.trim);

  const ty = by + 2;
  if (f.side) {
    // One skirt panel in profile, with a seam down the middle.
    run(ctx, ty, cx - 5, cx + 5, shade(base, 0.3));
    run(ctx, ty + 1, cx - 5, cx + 5, shade(base, 0.36));
    run(ctx, ty + 2, cx - 5, cx + 4, shade(base, 0.44));
    run(ctx, ty + 3, cx - 4, cx + 4, shade(base, 0.52));
    run(ctx, ty + 1, cx, cx, shade(base, 0.26));
    dot(ctx, cx - 4, ty + 1, pal.metalLight);
    dot(ctx, cx + 4, ty + 1, pal.metalLight);
    return;
  }
  // Shadow between the two plates keeps the crotch from reading as bare leg.
  rect(ctx, cx - 1, ty, 3, 4, shade(base, 0.5));
  for (const s of [-1, 1]) {
    const inner = cx + s * 2;
    const outer = cx + s * (belt - 1);
    const lo = Math.min(inner, outer);
    const hi = Math.max(inner, outer);
    run(ctx, ty, lo, hi, shade(base, 0.3));
    run(ctx, ty + 1, lo, hi, shade(base, 0.36));
    run(ctx, ty + 2, lo, hi - 1, shade(base, 0.44));
    run(ctx, ty + 3, lo + 1, hi - 1, shade(base, 0.52));
    run(ctx, ty, lo, hi, shade(base, 0.3));
    dot(ctx, cx + s * 5, ty + 1, pal.metalLight);
  }
}

function torso(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const top = f.chest.y - 3;
  const base = pal.cloth;
  rowShape(ctx, f.cx, top, TUNIC, base);
  // Lit left flank, belly shadow and a darker right edge.
  run(ctx, top + 1, f.cx - 8, f.cx - 6, tint(base, 0.24));
  run(ctx, top + 2, f.cx - 9, f.cx - 8, tint(base, 0.24));
  run(ctx, top + 9, f.cx - 7, f.cx + 2, shade(base, 0.1));
  run(ctx, top + 3, f.cx + 7, f.cx + 8, shade(base, 0.24));
  run(ctx, top + 4, f.cx + 7, f.cx + 8, shade(base, 0.24));
  run(ctx, top + 5, f.cx + 7, f.cx + 8, shade(base, 0.2));
  if (f.back) {
    // Spine seam down the back of the tunic.
    run(ctx, top + 2, f.cx - 1, f.cx, shade(base, 0.34));
    run(ctx, top + 3, f.cx + 1, f.cx + 1, tint(base, 0.2));
  } else if (!f.side) {
    // Centre seam on the breastplate.
    run(ctx, top + 3, f.cx + 1, f.cx + 1, shade(base, 0.2));
  }
  skirt(ctx, f, pal, top);
}

/** Profile torso: shallower, with the belly pushing forward. */
function torsoSide(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const top = f.chest.y - 3;
  const base = pal.cloth;
  const x = f.cx + 1;
  const rows: readonly (readonly [number, number, number])[] = [
    [0, -4, 4],
    [1, -5, 5],
    [2, -6, 5],
    [3, -6, 5],
    [4, -6, 5],
    [5, -6, 5],
    [6, -6, 5],
    [7, -5, 5],
    [8, -5, 4],
    [9, -4, 4],
    [10, -4, 3],
    [11, -3, 3],
  ];
  rowShape(ctx, x, top, rows, base);
  run(ctx, top + 1, x - 5, x - 1, tint(base, 0.22));
  run(ctx, top + 8, x + 2, x + 5, shade(base, 0.24));
  skirt(ctx, f, pal, top);
}

/* ------------------------------------------------------------------ */
/* Limbs                                                               */
/* ------------------------------------------------------------------ */

/** A chunky steel pauldron over the shoulder joint. */
function pauldron(ctx: CanvasRenderingContext2D, x: number, y: number, out: number, pal: Palette): void {
  const c = x + out * 2;
  run(ctx, y, c - 2, c + 2, pal.metalDark);
  run(ctx, y + 1, c - 3, c + 3, pal.metalDark);
  run(ctx, y + 2, c - 3, c + 4, pal.metalDark);
  run(ctx, y + 3, c - 3, c + 4, pal.metalDark);
  run(ctx, y + 4, c - 3, c + 3, pal.metalDark);
  run(ctx, y + 5, c - 2, c + 2, pal.metalDark);
  run(ctx, y, c - 1, c + 2, pal.metal);
  run(ctx, y + 1, c - 2, c + 3, pal.metal);
  run(ctx, y + 2, c - 2, c + 3, pal.metal);
  run(ctx, y + 3, c - 2, c + 3, pal.metal);
  run(ctx, y + 4, c - 2, c + 2, pal.metal);
  run(ctx, y + 1, c - 2, c - 1, pal.metalLight);
  dot(ctx, c + 3, y + 3, shade(pal.metal, 0.4));
}

/** Bare steel gauntlet at the end of a sleeve. */
function gauntlet(ctx: CanvasRenderingContext2D, x: number, y: number, far: boolean, pal: Palette): void {
  const shell = far ? pal.metalDark : pal.metal;
  run(ctx, y - 2, x - 1, x + 2, pal.metalDark);
  run(ctx, y - 1, x - 1, x + 2, shell);
  run(ctx, y, x - 1, x + 2, shell);
  run(ctx, y + 1, x, x + 1, shade(shell, 0.3));
  run(ctx, y - 2, x - 1, x + 1, far ? shell : pal.metalLight);
}

function arm(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette, b: Skeleton['armA'], far: boolean, out: number): void {
  const base = pal.cloth;
  const sleeve = far ? shade(base, 0.34) : base;
  // In profile the arm hangs in front of the body, so it has no ink underlay —
  // a black edge there would read as a slash across the belly. A darker sleeve
  // and one soft seam separate it from the tunic instead.
  const ox = f.side && !far ? 3 : 0;
  const ax = b.a.x + ox;
  const bx = b.b.x + ox;
  const cx = b.c.x + ox;
  if (f.side && !far) {
    const sleeveSide = shade(base, 0.3);
    bar(ctx, ax, b.a.y, bx, b.b.y, 5, sleeveSide);
    bar(ctx, bx, b.b.y, cx, b.c.y, 5, sleeveSide);
    bar(ctx, ax + 2, b.a.y, bx + 2, b.b.y, 1, tint(base, 0.2));
    run(ctx, b.b.y, bx - 1, bx + 1, tint(base, 0.16));
  } else {
    bar(ctx, ax, b.a.y, bx, b.b.y, 7, INK);
    bar(ctx, bx, b.b.y, cx, b.c.y, 7, INK);
    bar(ctx, ax, b.a.y, bx, b.b.y, 5, sleeve);
    bar(ctx, bx, b.b.y, cx, b.c.y, 5, sleeve);
    run(ctx, b.b.y, bx - 2, bx + 1, far ? sleeve : tint(sleeve, 0.22));
  }
  gauntlet(ctx, cx, Math.min(35, b.c.y + (f.side ? 3 : 2)), far, pal);
  // In profile the far pauldron hides behind the near one, which caps the
  // hanging arm instead of sitting on the chest.
  if (f.side) {
    if (!far) pauldron(ctx, ax - 2, b.a.y - 1, 0, pal);
  } else {
    pauldron(ctx, b.a.x, b.a.y - 1, out, pal);
  }
}

/** Armoured sabaton: blue steel shell with a bright toe cap. */
function sabaton(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  far: boolean,
  half: number,
  toe: number,
  pal: Palette,
): void {
  const base = far ? shade(pal.cloth, 0.44) : shade(pal.cloth, 0.24);
  const rim = shade(pal.cloth, 0.6);
  const bx = Math.round(x);
  const by = Math.round(y);
  for (let r = 0; r < 4; r++) run(ctx, by - 3 + r, bx - half, bx + half, rim);
  for (let r = 0; r < 3; r++) run(ctx, by - 3 + r, bx - half + 1, bx + half - 1, base);
  if (toe > 0) {
    run(ctx, by - 2, bx + half, bx + half - 1 + toe, rim);
    run(ctx, by - 1, bx + half, bx + half - 1 + toe, base);
    run(ctx, by - 1, bx + half, bx + half - 1 + toe, pal.metal);
    run(ctx, by, bx - half, bx + half - 1 + toe, rim);
  }
  run(ctx, by - 3, bx - half + 1, bx + half - 2, tint(base, 0.2));
  run(ctx, by - 1, bx - half + 2, bx + half - 1, pal.metal);
  dot(ctx, bx + half - 2, by - 1, pal.metalLight);
  dot(ctx, bx - half + 1, by - 2, far ? base : tint(base, 0.3));
}

function legs(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const cow = shade(pal.cloth, 0.36);
  const half = f.side ? 2 : 3;
  for (const [leg, far] of [[f.legB, true], [f.legA, false]] as const) {
    const col = far ? shade(cow, 0.3) : cow;
    bar(ctx, leg.a.x, leg.a.y, leg.b.x, leg.b.y, 6, INK);
    bar(ctx, leg.b.x, leg.b.y, leg.c.x, leg.c.y - 3, 6, INK);
    bar(ctx, leg.a.x, leg.a.y, leg.b.x, leg.b.y, 4, col);
    bar(ctx, leg.b.x, leg.b.y, leg.c.x, leg.c.y - 3, 4, col);
    sabaton(ctx, leg.c.x, leg.c.y, far, half, f.side ? 2 : 0, pal);
  }
}

/* ------------------------------------------------------------------ */
/* Entry points                                                        */
/* ------------------------------------------------------------------ */

export function drawKnightBody(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  // Legs first so the tassets sit over the thighs.
  legs(ctx, f, pal);
  if (f.side) {
    // The far arm sits behind the torso; the near one hangs in front.
    arm(ctx, f, pal, f.armB, true, 1);
    torsoSide(ctx, f, pal);
    arm(ctx, f, pal, f.armA, false, -1);
    return;
  }
  torso(ctx, f, pal);
  arm(ctx, f, pal, f.armB, true, 1);
  arm(ctx, f, pal, f.armA, false, -1);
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
  drawKnightHelm(ctx, f, pal);
}
