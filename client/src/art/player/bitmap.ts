/**
 * Plumed-knight sprite sheet.
 *
 * The knight is the one class drawn from a supplied bitmap instead of the
 * procedural rig: a 4×3 sheet of chibi frames.
 *
 *   columns  idle · walk A · walk B · dash
 *   rows     front (down) · side · back (up)
 *
 * Every cell is 288×288 px, registered so the boot soles sit on y=264 (the
 * 44-unit ground line at 6× density) and the figure is centred on x=144. The
 * sheet is generated once by `tools/knight-sheet.py` from the painted
 * reference in `art-src/knight-reference.png`; runtime code only slices it, so
 * the artwork is never redrawn.
 *
 * The supplied side walk only has two drawn contacts, which read as a shuffle.
 * The same tool cuts the side walk-A legs out of the sheet, swings them around
 * the hip and writes an eight-frame strip to `knight-side.png`. Side walk uses
 * that strip; every other pose still comes from the four-column sheet.
 */
import type { AnimState, Dir } from './pose';

export const KNIGHT_SHEET_KEY = 'knight-sheet';
export const KNIGHT_SHEET_URL = 'art/knight-sheet.png';
export const KNIGHT_CELL_PX = 288;
export const KNIGHT_COLS = 4;
export const KNIGHT_ROWS = 3;

export const KNIGHT_SIDE_KEY = 'knight-side';
export const KNIGHT_SIDE_URL = 'art/knight-side.png';
export const KNIGHT_SIDE_CELL_PX = 144;
export const KNIGHT_SIDE_FRAMES = 8;

export interface KnightCell {
  col: number;
  row: number;
}

/**
 * Map a game animation pose onto the four supplied poses. Walk has two drawn
 * contacts, so they are held for two of the eight animation frames each. The
 * dash drawing doubles as the braced attack pose.
 */
export function knightCell(state: AnimState, frame: number): KnightCell {
  if (state === 'walk') return { col: 1 + (Math.floor(frame / 2) % 2), row: 0 };
  if (state === 'attack' || state === 'dash') return { col: 3, row: 0 };
  return { col: 0, row: 0 };
}

/** Row order in the sheet: front, side, back. */
export function knightRow(dir: Dir): number {
  if (dir === 'down') return 0;
  if (dir === 'up') return 2;
  return 1;
}

export function knightFrame(dir: Dir, state: AnimState, frame: number): KnightCell {
  return { col: knightCell(state, frame).col, row: knightRow(dir) };
}

/** Side walk is the one animation taken from the baked eight-frame rig. */
export function knightUsesSideWalk(dir: Dir, state: AnimState): boolean {
  return dir === 'side' && state === 'walk';
}

/** Wrap a walk frame onto the eight rig cells. */
export function knightSideWalkFrame(frame: number): number {
  return ((frame % KNIGHT_SIDE_FRAMES) + KNIGHT_SIDE_FRAMES) % KNIGHT_SIDE_FRAMES;
}

/**
 * Draw one 48-unit knight frame from a cell of the sheet. The caller has
 * already scaled the context to the render density, so the destination is the
 * logical 48 px figure and the source cell is downsampled to match.
 *
 * `sideSheet` is the baked side walk strip. When it is present the side walk
 * frames come from it; otherwise the two-contact side walk on the main sheet
 * is used, so a missing strip degrades instead of throwing.
 */
export function drawKnightBitmap(
  ctx: CanvasRenderingContext2D,
  sheet: CanvasImageSource,
  sideSheet: CanvasImageSource | undefined,
  grid: number,
  dir: Dir,
  state: AnimState,
  frame: number,
  cloth: number,
): void {
  if (sideSheet && knightUsesSideWalk(dir, state)) {
    const cell = knightSideWalkFrame(frame);
    ctx.drawImage(
      sideSheet,
      cell * KNIGHT_SIDE_CELL_PX,
      0,
      KNIGHT_SIDE_CELL_PX,
      KNIGHT_SIDE_CELL_PX,
      0,
      0,
      grid,
      grid,
    );
    remapCloth(ctx, cloth);
    return;
  }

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
