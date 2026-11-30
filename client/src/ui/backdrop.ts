/**
 * Background "cover" maths for full-bleed menu art. The art is scaled until it
 * covers the view, then positioned so a focus point stays visible instead of
 * being cropped away on tall or wide screens.
 */

export interface CoverRect {
  /** Scale applied to the source image. */
  scale: number;
  /** Top-left of the drawn image, relative to the view. May be negative. */
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Fit source art over a view, cropping the overflow.
 *
 * @param focusX 0–1 point of the source and view that stay aligned.
 * @param focusY 0–1 vertical point; 0.5 centres, lower values keep more sky.
 */
export function coverRect(
  sourceW: number,
  sourceH: number,
  viewW: number,
  viewH: number,
  focusX = 0.5,
  focusY = 0.5,
): CoverRect {
  const sw = sourceW > 0 ? sourceW : 1;
  const sh = sourceH > 0 ? sourceH : 1;
  const scale = Math.max(viewW / sw, viewH / sh);
  const width = sw * scale;
  const height = sh * scale;
  return {
    scale,
    x: viewW * focusX - width * focusX,
    y: viewH * focusY - height * focusY,
    width,
    height,
  };
}

/** True when the rect has no gaps inside the view. */
export function coversView(rect: CoverRect, viewW: number, viewH: number): boolean {
  return rect.x <= 0.01 && rect.y <= 0.01 && rect.x + rect.width >= viewW - 0.01 && rect.y + rect.height >= viewH - 0.01;
}
