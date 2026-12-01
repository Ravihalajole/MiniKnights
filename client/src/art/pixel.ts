import Phaser from 'phaser';
import { RENDER_SCALE } from '@shared';
import { css, rgba } from './palette';

export type Ctx = CanvasRenderingContext2D;

/** World display scale for a texture forged at `RENDER_SCALE`. */
export const ART_INV = 1 / RENDER_SCALE;

export interface TextureOptions {
  /** Render at this multiple of the logical size, so sprites can show more detail. */
  artScale?: number;
  /** Draw larger, then downsample, to anti-alias every edge. */
  superSample?: number;
  /** Sample the stored texture with nearest-neighbour, for pixel art. */
  nearest?: boolean;
}

/**
 * Paint a texture from code. By default every shape is rendered at 2× and
 * box-filtered down, which removes the hard pixel-art jaggies while leaving
 * the authoring coordinates untouched. `artScale` stores the texture at the
 * game-wide `RENDER_SCALE`, so the same drawing code gains real pixels on a
 * high-density phone; world sprites then use `ART_INV` to keep their size.
 */
export function makeTexture(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: Ctx) => void,
  opts: TextureOptions = {},
): void {
  const artScale = Math.max(1, opts.artScale ?? RENDER_SCALE);
  const ss = Math.max(1, Math.min(4, Math.round(opts.superSample ?? 2)));
  const texW = Math.round(w * artScale);
  const texH = Math.round(h * artScale);
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, texW, texH);
  if (!tex) {
    console.error(`[MK] could not create texture ${key}`);
    return;
  }
  if (opts.nearest && typeof tex.setFilter === 'function') {
    // 1 = NEAREST. Read the constant defensively so the art tests, which stub
    // Phaser out, can still forge every texture.
    const mode = Phaser.Textures?.FilterMode?.NEAREST ?? 1;
    tex.setFilter(mode);
  }
  const ctx = tex.getContext() as Ctx;
  ctx.imageSmoothingEnabled = true;

  const paintDirect = (): void => {
    ctx.save();
    ctx.scale(artScale, artScale);
    draw(ctx);
    ctx.restore();
    tex.refresh();
  };

  if (ss <= 1) {
    paintDirect();
    return;
  }

  const stageKey = `__ss_${key}`;
  const stage = scene.textures.createCanvas(stageKey, texW * ss, texH * ss);
  const source = stage?.canvas as HTMLCanvasElement | undefined;
  if (!stage || !source) {
    paintDirect();
    return;
  }
  const sctx = stage.getContext() as Ctx;
  sctx.imageSmoothingEnabled = true;
  sctx.save();
  sctx.scale(artScale * ss, artScale * ss);
  draw(sctx);
  sctx.restore();
  ctx.drawImage(source, 0, 0, texW, texH);
  tex.refresh();
  scene.textures.remove(stageKey);
}

export function rect(ctx: Ctx, x: number, y: number, w: number, h: number, color: number, alpha = 1): void {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = css(color);
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  ctx.globalAlpha = 1;
}

/** Filled rounded rectangle, the base shape for the modern chibi art pass. */
export function roundRect(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  color: number,
  alpha = 1,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = css(color);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** Vertical two-stop gradient inside a rectangle, clipped to a rounded shape. */
export function vGradient(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  top: number,
  bottom: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, css(top));
  g.addColorStop(1, css(bottom));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  ctx.fill();
}

/** Soft elliptical ground shadow with a light falloff. */
export function softShadow(
  ctx: Ctx,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  alpha = 0.35,
): void {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
  g.addColorStop(0, rgba(0x000000, alpha));
  g.addColorStop(0.55, rgba(0x000000, alpha * 0.7));
  g.addColorStop(1, rgba(0x000000, 0));
  ctx.fillStyle = g;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function ellipse(
  ctx: Ctx,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: number,
  alpha = 1,
): void {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = css(color);
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function line(
  ctx: Ctx,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: number,
  thickness = 1,
  alpha = 1,
): void {
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = css(color);
  ctx.lineWidth = thickness;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

export function polygon(ctx: Ctx, points: number[][], color: number, alpha = 1): void {
  if (points.length < 3) return;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = css(color);
  ctx.beginPath();
  const first = points[0] as number[];
  ctx.moveTo(first[0] as number, first[1] as number);
  for (let i = 1; i < points.length; i++) {
    const p = points[i] as number[];
    ctx.lineTo(p[0] as number, p[1] as number);
  }
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function noise(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  color: number,
  density: number,
  rng: () => number,
  alpha = 1,
): void {
  const count = Math.floor(w * h * density);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = css(color);
  for (let i = 0; i < count; i++) {
    ctx.fillRect(x + Math.floor(rng() * w), y + Math.floor(rng() * h), 1, 1);
  }
  ctx.globalAlpha = 1;
}

export function dither(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  color: number,
  step = 2,
  alpha = 1,
): void {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = css(color);
  for (let yy = 0; yy < h; yy += step) {
    for (let xx = (yy / step) % 2 === 0 ? 0 : step / 2; xx < w; xx += step) {
      ctx.fillRect(Math.round(x + xx), Math.round(y + yy), 1, 1);
    }
  }
  ctx.globalAlpha = 1;
}

/**
 * Adds a 1 px outline around all opaque pixels.
 *
 * Textures are forged at `RENDER_SCALE`, so the drawing context's backing
 * store is larger than the logical size the art code authors. The outline is
 * applied in backing-store pixels, which keeps it exactly one texture texel
 * thick at every density.
 */
export function outline(ctx: Ctx, color: number): void {
  const canvas = (ctx as Ctx & { canvas?: { width: number; height: number } }).canvas;
  const tw = canvas?.width ?? 0;
  const th = canvas?.height ?? 0;
  if (!tw || !th) return;
  const img = ctx.getImageData(0, 0, tw, th);
  const src = new Uint8ClampedArray(img.data);
  const r = (color >> 16) & 0xff;
  const g = (color >> 8) & 0xff;
  const b = color & 0xff;
  const alphaAt = (x: number, y: number): number => {
    if (x < 0 || y < 0 || x >= tw || y >= th) return 0;
    return src[(y * tw + x) * 4 + 3] as number;
  };
  for (let y = 0; y < th; y++) {
    for (let x = 0; x < tw; x++) {
      const i = (y * tw + x) * 4;
      if ((src[i + 3] as number) > 20) continue;
      if (
        alphaAt(x - 1, y) > 60 ||
        alphaAt(x + 1, y) > 60 ||
        alphaAt(x, y - 1) > 60 ||
        alphaAt(x, y + 1) > 60
      ) {
        img.data[i] = r;
        img.data[i + 1] = g;
        img.data[i + 2] = b;
        img.data[i + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

export function shade(ctx: Ctx, x: number, y: number, w: number, h: number, amount: number): void {
  ctx.fillStyle = rgba(0x000000, Math.abs(amount));
  if (amount > 0) {
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  } else {
    ctx.fillStyle = rgba(0xffffff, -amount);
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
}

export function radial(ctx: Ctx, cx: number, cy: number, radius: number, inner: string, outer: string): void {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  g.addColorStop(0, inner);
  g.addColorStop(0.55, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
}

export function px(ctx: Ctx, x: number, y: number, color: number, alpha = 1): void {
  rect(ctx, x, y, 1, 1, color, alpha);
}
