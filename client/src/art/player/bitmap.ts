/**
 * Plumed-knight sprite sheet.
 *
 * The knight is the one class drawn from a supplied bitmap instead of the
 * procedural rig: a 10×3 sheet of chibi frames.
 *
 *   columns  idle · walk 1 … walk 8 · dash
 *   rows     front (down) · side · back (up)
 *
 * Every cell is 288×288 px, registered so the boot soles sit on y=264 (the
 * 44-unit ground line at 6× density) and the figure is centred on x=144. The
 * sheet is generated once by `tools/knight-sheet.py` from the generated sheet
 * in `art-src/knight-2.png`; runtime code only slices it, so the artwork is
 * never redrawn.
 *
 * The walk cycle is eight drawn frames in every direction, so the knight no
 * longer repeats two contacts or borrows a cutout rig. The dash drawing
 * doubles as the braced attack pose.
 *
 * The side row is stored in drawing order: it holds the same lifted foot for
 * two frames and then shuffles through the other poses, which stalls the loop.
 * `KNIGHT_SIDE_WALK_ORDER` replays the same eight cells so the support foot
 * alternates on every frame and the cycle never holds a spread stance.
 */
import type { AnimState, Dir } from './pose';

export const KNIGHT_SHEET_KEY = 'knight-sheet';
export const KNIGHT_SHEET_URL = 'art/knight-sheet.png';
export const KNIGHT_CELL_PX = 288;
export const KNIGHT_COLS = 10;
export const KNIGHT_ROWS = 3;

/** First and last walk columns, and the dash/attack column. */
export const KNIGHT_WALK_FIRST = 1;
export const KNIGHT_WALK_LAST = 8;
export const KNIGHT_DASH_COL = 9;

/**
 * Playback order of the side walk cells, as 0-based offsets into the eight
 * walk columns. The sheet stores the poses in drawing order, which groups the
 * front-lifted and back-lifted contacts so the same foot is held up twice in a
 * row. This order alternates the support foot every frame and uses the two
 * passing drawings between the steps. The front and back rows already read
 * correctly in sheet order and are not reordered.
 */
export const KNIGHT_SIDE_WALK_ORDER = [0, 1, 2, 3, 6, 5, 4, 7] as const;

export interface KnightCell {
  col: number;
  row: number;
}

/**
 * Map a game animation pose onto the supplied columns: idle, eight walk
 * frames, then the dash/attack pose. Idle still plays a four-frame breath at
 * the runtime level, but all four frames share the single idle drawing.
 */
export function knightCell(state: AnimState, frame: number, dir: Dir = 'down'): KnightCell {
  if (state === 'walk') {
    const count = KNIGHT_WALK_LAST - KNIGHT_WALK_FIRST + 1;
    const step = ((Math.floor(frame) % count) + count) % count;
    const offset = dir === 'side' ? KNIGHT_SIDE_WALK_ORDER[step]! : step;
    return { col: KNIGHT_WALK_FIRST + offset, row: 0 };
  }
  if (state === 'attack' || state === 'dash') return { col: KNIGHT_DASH_COL, row: 0 };
  return { col: 0, row: 0 };
}

/** Row order in the sheet: front, side, back. */
export function knightRow(dir: Dir): number {
  if (dir === 'down') return 0;
  if (dir === 'up') return 2;
  return 1;
}

export function knightFrame(dir: Dir, state: AnimState, frame: number): KnightCell {
  // The back-view dash drawing reads as a low crouch rather than an aimed
  // shot, so an attack facing away from the camera keeps the idle drawing.
  if (dir === 'up' && state === 'attack') return { col: 0, row: knightRow(dir) };
  return { col: knightCell(state, frame, dir).col, row: knightRow(dir) };
}

/**
 * Walk frame time for the knight. The drawn stride is mostly hidden in the
 * front and back views, so the same cadence reads as a fast shuffle; those
 * directions hold each frame longer. The side view keeps the shared timing.
 */
export function knightWalkTime(dir: Dir, base: number): number {
  return dir === 'side' ? base : base * 1.5;
}

/**
 * Draw one 48-unit knight frame from a cell of the sheet. The caller has
 * already scaled the context to the render density, so the destination is the
 * logical 48 px figure and the source cell is downsampled to match.
 */
export function drawKnightBitmap(
  ctx: CanvasRenderingContext2D,
  sheet: CanvasImageSource,
  grid: number,
  dir: Dir,
  state: AnimState,
  frame: number,
  cloth: number,
): void {
  const { col, row } = knightFrame(dir, state, frame);
  ctx.drawImage(
    sheet,
    col * KNIGHT_CELL_PX,
    row * KNIGHT_CELL_PX,
    KNIGHT_CELL_PX,
    KNIGHT_CELL_PX,
    0,
    0,
    grid,
    grid,
  );
  remapCloth(ctx, cloth);
}

interface Hsl {
  h: number;
  s: number;
  l: number;
}

function rgbToHsl(r: number, g: number, b: number): Hsl {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
  else if (max === gn) h = ((bn - rn) / d + 2) * 60;
  else h = ((rn - gn) / d + 4) * 60;
  return { h, s, l };
}

function hueToRgb(p: number, q: number, t: number): number {
  let x = t;
  if (x < 0) x += 1;
  if (x > 1) x -= 1;
  if (x < 1 / 6) return p + (q - p) * 6 * x;
  if (x < 1 / 2) return q;
  if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
  return p;
}

function hslToRgb({ h, s, l }: Hsl): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hk = h / 360;
  return [
    Math.round(hueToRgb(p, q, hk + 1 / 3) * 255),
    Math.round(hueToRgb(p, q, hk) * 255),
    Math.round(hueToRgb(p, q, hk - 1 / 3) * 255),
  ];
}

/**
 * Recolour the blue armour of the drawn frame.
 *
 * The helm, tabard and sabatons are the one saturated blue family in the
 * reference; steel (low saturation), the red crest, leather and the dark
 * outline all fall outside the band, so a hue/saturation swap leaves the
 * material read intact. Lightness is preserved so every fold in the supplied
 * artwork keeps its shading. The whole armour follows the suit colour, which
 * is why the knight has no separate hat slot.
 */
function remapCloth(ctx: CanvasRenderingContext2D, cloth: number): void {
  const canvas = (ctx as CanvasRenderingContext2D & { canvas?: { width: number; height: number } })
    .canvas;
  const w = canvas?.width ?? 0;
  const h = canvas?.height ?? 0;
  if (!w || !h) return;
  const target = rgbToHsl((cloth >> 16) & 0xff, (cloth >> 8) & 0xff, cloth & 0xff);
  const img = ctx.getImageData(0, 0, w, h);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    if ((data[i + 3] as number) === 0) continue;
    const src = rgbToHsl(data[i] as number, data[i + 1] as number, data[i + 2] as number);
    if (src.s < 0.42 || src.l < 0.11 || src.h < 185 || src.h > 265) continue;
    const out = hslToRgb({ h: target.h, s: Math.min(1, target.s * (src.s / 0.72)), l: src.l });
    data[i] = out[0];
    data[i + 1] = out[1];
    data[i + 2] = out[2];
  }
  ctx.putImageData(img, 0, 0);
}
