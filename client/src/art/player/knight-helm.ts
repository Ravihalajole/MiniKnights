/**
 * The knight's great helm: a huge round blue dome, a five-barred steel visor
 * and a red crest. Drawn from the supplied reference sheet and rebuilt on whole
 * pixels so the soft painted shading never turns to mush at 48 px.
 */
import { shade, tint } from './palette';
import { dot, rowShape, run, type Row } from './pixels';
import type { Skeleton } from './rig';
import type { Palette } from './types';

const SLOT = 0x1c2534;
const RED = 0xe0402f;
const RED_DARK = 0xa62c1d;
const RED_LIGHT = 0xff7a5e;

/* ------------------------------------------------------------------ */
/* Great helm                                                          */
/* ------------------------------------------------------------------ */

/** Dome silhouette as offsets from the head centre. */
const DOME: readonly Row[] = [
  [0, -3, 2],
  [1, -5, 4],
  [2, -7, 6],
  [3, -8, 7],
  [4, -9, 8],
  [5, -10, 9],
  [6, -10, 9],
  [7, -10, 9],
  [8, -10, 9],
  [9, -10, 9],
  [10, -8, 7],
  [11, -7, 6],
  [12, -6, 5],
  [13, -5, 4],
  [14, -4, 3],
];

/** Profile dome: fuller at the back, tapering to the chin. */
const DOME_SIDE: readonly Row[] = [
  [0, -3, 2],
  [1, -5, 3],
  [2, -7, 4],
  [3, -8, 5],
  [4, -9, 4],
  [5, -10, 5],
  [6, -10, 5],
  [7, -10, 5],
  [8, -10, 5],
  [9, -9, 4],
  [10, -8, 3],
  [11, -7, 2],
  [12, -6, 1],
  [13, -5, 0],
  [14, -4, -1],
];

/** Front visor: the dark slots between the steel bars. */
const SLOTS: readonly (readonly [number, number])[] = [
  [-7, -6],
  [-4, -3],
  [-1, 0],
  [2, 3],
  [5, 6],
];
/** The single-pixel bars between the slots. */
const SLAT_X: readonly number[] = [-5, -2, 1, 4];

/** Paint the dome with a lit crown and a shadowed right flank. */
function dome(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rows: readonly Row[],
  base: number,
): void {
  rowShape(ctx, x, y, rows, base);
  const light = tint(base, 0.3);
  const dark = shade(base, 0.32);
  for (let i = 0; i < rows.length; i++) {
    const [dy, x0, x1] = rows[i]!;
    const lit = i < 8 ? Math.min(3, Math.max(1, Math.round((x1 - x0) / 3))) : 0;
    if (lit > 0) run(ctx, y + dy, x + x0, x + x0 + lit, light);
    run(ctx, y + dy, x + x1 - 1, x + x1, dark);
    // Soft belly of the dome just inside the rim.
    if (i > 2 && i < 10) dot(ctx, x + x1 - 2, y + dy, shade(base, 0.16));
  }
}

function helmFront(ctx: CanvasRenderingContext2D, h: Skeleton['head'], pal: Palette): void {
  const top = h.y - 3;
  const base = pal.cloth;
  dome(ctx, h.x, top, DOME, base);
  // Chin rim below the visor.
  run(ctx, top + 13, h.x - 6, h.x + 5, shade(base, 0.42));
  run(ctx, top + 14, h.x - 4, h.x + 3, shade(base, 0.54));

  // Visor inset into the dome, leaving a blue rim on every side: a grey brow,
  // three rows of bars and a steel rail. Just one small glint, so the band
  // reads as recessed steel instead of a white cap.
  const vy = top + 4;
  run(ctx, vy, h.x - 8, h.x + 7, pal.metal);
  run(ctx, vy, h.x - 7, h.x - 5, pal.metalLight);
  run(ctx, vy + 1, h.x - 8, h.x + 7, pal.metalDark);
  run(ctx, vy + 1, h.x - 1, h.x, SLOT);
  for (let row = 0; row < 3; row++) {
    const y = vy + 2 + row;
    run(ctx, y, h.x - 8, h.x + 7, pal.metal);
    for (const [a, b] of SLOTS) run(ctx, y, h.x + a, h.x + b, SLOT);
    if (row === 0) for (const s of SLAT_X) dot(ctx, h.x + s, y, pal.metalLight);
    if (row === 2) for (const [a, b] of SLOTS) run(ctx, y, h.x + a, h.x + b, shade(SLOT, 0.25));
  }
  run(ctx, vy + 5, h.x - 8, h.x + 7, pal.metal);
  run(ctx, vy + 5, h.x - 7, h.x - 5, pal.metalLight);
  dot(ctx, h.x + 6, vy + 5, pal.metalDark);
}

function helmSide(ctx: CanvasRenderingContext2D, h: Skeleton['head'], pal: Palette): void {
  const top = h.y - 3;
  const base = pal.cloth;
  dome(ctx, h.x, top, DOME_SIDE, base);

  // Neck guard below the dome, behind the chin.
  run(ctx, top + 12, h.x - 6, h.x + 1, shade(base, 0.4));
  run(ctx, top + 13, h.x - 4, h.x + 1, shade(base, 0.52));

  // The barred visor is a steel box that stands proud of the dome: a lit brow,
  // three rows of slats, a rail and a dark lip underneath.
  const vy = top + 5;
  run(ctx, vy, h.x + 2, h.x + 7, pal.metal);
  run(ctx, vy, h.x + 2, h.x + 4, pal.metalLight);
  for (let row = 0; row < 3; row++) {
    const y = vy + 1 + row;
    run(ctx, y, h.x + 2, h.x + 7, pal.metalDark);
    run(ctx, y, h.x + 3, h.x + 7, pal.metal);
    run(ctx, y, h.x + 4, h.x + 4, SLOT);
    run(ctx, y, h.x + 6, h.x + 6, SLOT);
    if (row === 1) run(ctx, y, h.x + 5, h.x + 5, pal.metalLight);
  }
  run(ctx, vy + 4, h.x + 2, h.x + 7, pal.metal);
  run(ctx, vy + 4, h.x + 3, h.x + 6, pal.metalLight);
  run(ctx, vy + 5, h.x + 2, h.x + 6, pal.metalDark);
  // Cheek plate sweeping back from under the visor.
  run(ctx, vy + 5, h.x - 6, h.x + 3, pal.metal);
  run(ctx, vy + 6, h.x - 5, h.x + 3, pal.metalDark);
  dot(ctx, h.x + 7, vy + 4, pal.metalLight);
}

function helmBack(ctx: CanvasRenderingContext2D, h: Skeleton['head'], pal: Palette): void {
  const top = h.y - 3;
  const base = pal.cloth;
  dome(ctx, h.x, top, DOME, base);
  run(ctx, top + 13, h.x - 6, h.x + 5, shade(base, 0.4));
  run(ctx, top + 14, h.x - 4, h.x + 3, shade(base, 0.52));
  // Small plate seam under the crest.
  run(ctx, top + 10, h.x - 4, h.x + 3, shade(base, 0.3));
}

/* ------------------------------------------------------------------ */
/* Crest                                                               */
/* ------------------------------------------------------------------ */

function crest(ctx: CanvasRenderingContext2D, f: Skeleton): void {
  const h = f.head;
  const py = h.y - 12;
  if (f.side) {
    // A small mohawk plume that arcs from the brow back over the crown.
    run(ctx, py, h.x - 2, h.x + 1, RED);
    run(ctx, py + 1, h.x - 4, h.x + 1, RED);
    run(ctx, py + 2, h.x - 6, h.x + 1, RED);
    run(ctx, py + 3, h.x - 7, h.x + 2, RED);
    run(ctx, py + 4, h.x - 8, h.x + 2, RED);
    run(ctx, py + 5, h.x - 8, h.x + 1, RED);
    run(ctx, py + 6, h.x - 8, h.x, RED);
    run(ctx, py + 7, h.x - 8, h.x - 1, RED);
    run(ctx, py + 8, h.x - 7, h.x - 2, RED);
    run(ctx, py + 9, h.x - 7, h.x - 3, RED);
    run(ctx, py + 10, h.x - 6, h.x - 4, RED);
    run(ctx, py + 11, h.x - 5, h.x - 4, RED);
    run(ctx, py + 8, h.x - 6, h.x - 2, RED);
    run(ctx, py, h.x - 2, h.x, RED_LIGHT);
    run(ctx, py + 1, h.x - 4, h.x - 2, RED_LIGHT);
    run(ctx, py + 2, h.x - 6, h.x - 4, RED_LIGHT);
    run(ctx, py + 3, h.x - 7, h.x - 5, RED_LIGHT);
    run(ctx, py + 4, h.x - 8, h.x - 6, RED_LIGHT);
    run(ctx, py + 3, h.x + 1, h.x + 2, RED_DARK);
    run(ctx, py + 4, h.x, h.x + 2, RED_DARK);
    run(ctx, py + 5, h.x - 2, h.x + 1, RED_DARK);
    run(ctx, py + 6, h.x - 4, h.x, RED_DARK);
    run(ctx, py + 7, h.x - 6, h.x - 1, RED_DARK);
    run(ctx, py + 8, h.x - 5, h.x - 2, RED_DARK);
    run(ctx, py + 9, h.x - 5, h.x - 3, RED_DARK);
    return;
  }
  if (f.back) {
    // A teardrop plume hanging down the back of the helm.
    run(ctx, py, h.x - 3, h.x + 2, RED);
    run(ctx, py + 1, h.x - 4, h.x + 3, RED);
    run(ctx, py + 2, h.x - 4, h.x + 3, RED);
    run(ctx, py + 3, h.x - 4, h.x + 3, RED);
    run(ctx, py + 4, h.x - 4, h.x + 3, RED);
    run(ctx, py + 5, h.x - 3, h.x + 2, RED);
    run(ctx, py + 6, h.x - 3, h.x + 2, RED);
    run(ctx, py + 7, h.x - 3, h.x + 2, RED);
    run(ctx, py + 8, h.x - 2, h.x + 1, RED);
    run(ctx, py + 9, h.x - 1, h.x, RED);
    run(ctx, py, h.x - 3, h.x - 1, RED_LIGHT);
    run(ctx, py + 1, h.x - 4, h.x - 2, RED_LIGHT);
    run(ctx, py + 2, h.x - 4, h.x - 3, RED_LIGHT);
    run(ctx, py + 1, h.x + 1, h.x + 3, RED_DARK);
    run(ctx, py + 2, h.x + 2, h.x + 3, RED_DARK);
    run(ctx, py + 3, h.x + 2, h.x + 3, RED_DARK);
    run(ctx, py + 4, h.x + 1, h.x + 3, RED_DARK);
    run(ctx, py + 5, h.x, h.x + 2, RED_DARK);
    run(ctx, py + 6, h.x - 1, h.x + 2, RED_DARK);
    run(ctx, py + 7, h.x - 1, h.x + 2, RED_DARK);
    run(ctx, py + 8, h.x, h.x + 1, RED_DARK);
    return;
  }
  // Front: a flame-shaped fin on the crown, widest where it meets the helm.
  run(ctx, py, h.x - 2, h.x + 1, RED);
  run(ctx, py + 1, h.x - 3, h.x + 2, RED);
  run(ctx, py + 2, h.x - 4, h.x + 3, RED);
  run(ctx, py + 3, h.x - 4, h.x + 3, RED);
  run(ctx, py + 4, h.x - 4, h.x + 3, RED);
  run(ctx, py + 5, h.x - 5, h.x + 4, RED);
  run(ctx, py + 6, h.x - 5, h.x + 4, RED);
  run(ctx, py + 7, h.x - 5, h.x + 4, RED);
  run(ctx, py + 8, h.x - 4, h.x + 3, RED);
  run(ctx, py, h.x - 2, h.x, RED_LIGHT);
  run(ctx, py + 1, h.x - 3, h.x - 1, RED_LIGHT);
  run(ctx, py + 2, h.x - 4, h.x - 2, RED_LIGHT);
  run(ctx, py + 3, h.x - 4, h.x - 2, RED_LIGHT);
  run(ctx, py + 4, h.x - 4, h.x - 2, RED_LIGHT);
  run(ctx, py + 5, h.x - 5, h.x - 3, RED_LIGHT);
  run(ctx, py + 2, h.x + 2, h.x + 3, RED_DARK);
  run(ctx, py + 3, h.x + 2, h.x + 3, RED_DARK);
  run(ctx, py + 4, h.x + 1, h.x + 3, RED_DARK);
  run(ctx, py + 5, h.x + 1, h.x + 4, RED_DARK);
  run(ctx, py + 6, h.x + 1, h.x + 4, RED_DARK);
  run(ctx, py + 7, h.x, h.x + 4, RED_DARK);
  run(ctx, py + 8, h.x - 1, h.x + 3, RED_DARK);
}

/** Paint the helm and plume for the current direction. */
export function drawKnightHelm(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  if (f.side) helmSide(ctx, f.head, pal);
  else if (f.back) helmBack(ctx, f.head, pal);
  else helmFront(ctx, f.head, pal);
  crest(ctx, f);
}
