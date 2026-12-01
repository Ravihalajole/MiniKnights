import { RENDER_SCALE, VIEW_H, VIEW_W } from '@shared';

/**
 * The UI is authored at 960x540. Phones are wider (19.5:9–21:9), so the canvas
 * grows horizontally to match the device and gameplay uses the extra width.
 * Menus and HUD keep the 960-wide layout centred and scale it to the denser
 * backing store with their camera zoom.
 */

export const DESIGN_W = VIEW_W;
export const DESIGN_H = VIEW_H;
const MAX_W = 1600;

let width = DESIGN_W;

/** Pick a canvas width that matches the device aspect, never below the design. */
export function chooseGameWidth(winW: number, winH: number): number {
  if (!Number.isFinite(winW) || !Number.isFinite(winH) || winW <= 0 || winH <= 0) {
    width = DESIGN_W;
    return width;
  }
  const wanted = Math.round((DESIGN_H * winW) / winH);
  width = Math.max(DESIGN_W, Math.min(MAX_W, wanted));
  return width;
}

export function gameWidth(): number {
  return width;
}

/** Screen-space size of the empty strip on each side of the 960-wide layout. */
export function sideInset(): number {
  return Math.round((width - DESIGN_W) / 2);
}

/** World x of the left screen edge in a UI scene centred by `centerUiCamera`. */
export function uiLeft(): number {
  return -sideInset();
}

/** World x of the right screen edge in a UI scene centred by `centerUiCamera`. */
export function uiRight(): number {
  return width - sideInset();
}

/** Full canvas width in world units; use for full-bleed backdrops and overlays. */
export function uiWidth(): number {
  return width;
}

interface UiCamera {
  setZoom(zoom: number): unknown;
  centerOn(x: number, y: number): unknown;
}

/**
 * Centre a 960-wide UI scene in the wider canvas and scale the authored 960×540
 * layout up to the denser backing store. Because the zoom matches the canvas
 * density, the visible world width stays exactly `gameWidth()` logical units,
 * so every position and size in UI code keeps its original meaning.
 */
export function centerUiCamera(cam: UiCamera): void {
  cam.setZoom(RENDER_SCALE);
  cam.centerOn(DESIGN_W / 2, DESIGN_H / 2);
}
