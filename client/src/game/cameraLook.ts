import { CAM_DEADZONE_H, CAM_DEADZONE_W } from '@shared';

/**
 * Furthest the aim look-ahead may shift the knight off-centre, as a share of
 * the view.
 */
const OFF_CENTRE_Y = 0.27;
const OFF_CENTRE_X = 0.35;

/**
 * Share of the view kept clear at every edge. The top HUD strip covers about
 * 8% of the canvas and the knight is half a body tall, so 18% keeps the whole
 * character (head included) in the clear.
 */
const FRAME_MARGIN_Y = 0.18;
const FRAME_MARGIN_X = 0.08;

export interface LookOffset {
  x: number;
  y: number;
}

export interface Scroll {
  x: number;
  y: number;
}

/**
 * Cap the aim look-ahead so the camera target stays reasonable.
 *
 * The camera chases `player + look`, and the look distance itself (up to
 * ~193 px with the aim pad at full stretch) is more than half of the visible
 * 337 px height, so aiming down while walking up would push the knight far up
 * the screen. The limit is view-relative so it also holds on wide phone
 * canvases.
 */
export function clampLook(
  lookX: number,
  lookY: number,
  viewW: number,
  viewH: number,
): LookOffset {
  const maxX = viewW > 0 ? viewW * OFF_CENTRE_X : 0;
  const maxY = viewH > 0 ? viewH * OFF_CENTRE_Y : 0;
  return {
    x: clean(Math.max(-maxX, Math.min(maxX, lookX))),
    y: clean(Math.max(-maxY, Math.min(maxY, lookY))),
  };
}

/**
 * Hard guard that keeps the knight inside the picture.
 *
 * The deadzone leaves the camera a little short of (or past) its target, so the
 * knight can sit up to half a deadzone further off-centre than `clampLook`
 * predicts — and lag behind a walking knight adds more. Rather than guess, pin
 * the camera scroll so the knight always lands inside the safe band.
 *
 * `screenW`/`screenH` are the scaled canvas sizes and `zoom` the camera zoom, so
 * `screenW / zoom` is the strip of world the player actually sees.
 */
export function keepHeroInFrame(
  heroX: number,
  heroY: number,
  scrollX: number,
  scrollY: number,
  screenW: number,
  screenH: number,
  zoom: number,
): Scroll {
  const displayW = screenW / zoom;
  const displayH = screenH / zoom;
  const marginX = displayW * FRAME_MARGIN_X;
  const marginY = displayH * FRAME_MARGIN_Y;
  let x = scrollX;
  let y = scrollY;

  // Hero position relative to the top-left of the visible strip.
  const hx = heroX - (scrollX + (screenW - displayW) / 2);
  const hy = heroY - (scrollY + (screenH - displayH) / 2);
  if (hy < marginY) y -= marginY - hy;
  else if (hy > displayH - marginY) y += hy - (displayH - marginY);
  if (hx < marginX) x -= marginX - hx;
  else if (hx > displayW - marginX) x += hx - (displayW - marginX);
  return { x: clean(x), y: clean(y) };
}

/** Turn the `-0` that a zero-width clamp produces back into plain zero. */
function clean(value: number): number {
  return value === 0 ? 0 : value;
}
