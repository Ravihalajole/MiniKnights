// base/hairDetails.ts — Core Hairstyle Extension Architecture + Batch 1 (Hairstyles 1–10)

import type { HeadwearDef } from '@shared';
import type { CharacterPalette, ToneRamp } from './palette';
import type { Dir } from './pose';
import {
  OUTLINE_W,
  drawCelCapsule,
  drawCelEllipse,
  drawCelRoundedRect,
  eggPath,
} from './shapes';
import type { Skeleton } from './skeleton';

export interface DetailedHairDef extends HeadwearDef {
  readonly patternId: string;
  readonly secondary?: ToneRamp;
}

export interface HairRenderer {
  /** Drawn behind the head/torso (long waves, low pigtails, wolf-cut tails, jellyfish skirt). */
  readonly drawBack?: (
    ctx: CanvasRenderingContext2D,
    skeleton: Skeleton,
    hair: DetailedHairDef,
    palette: CharacterPalette,
    dir: Dir
  ) => void;
  /** Drawn over the head (crown volume, bangs, buns, clips, sprouts, crowns). */
  readonly drawFront: (
    ctx: CanvasRenderingContext2D,
    skeleton: Skeleton,
    hair: DetailedHairDef,
    palette: CharacterPalette,
    dir: Dir
  ) => void;
}

const HAIR_RENDERERS = new Map<string, HairRenderer>();

export function registerHairRenderer(patternId: string, renderer: HairRenderer): void {
  HAIR_RENDERERS.set(patternId, renderer);
}

export function getHairRenderer(patternId: string | undefined): HairRenderer | undefined {
  return patternId === undefined ? undefined : HAIR_RENDERERS.get(patternId);
}

export function asDetailedHair(hair: HeadwearDef): DetailedHairDef | null {
  if (hair.patternId === undefined) return null;
  return hair as DetailedHairDef;
}

// ============================================================================
// SHARED DETERMINISTIC HAIR HELPERS
// ============================================================================

export function withHeadTransform(
  ctx: CanvasRenderingContext2D,
  skeleton: Skeleton,
  fn: (rx: number, ry: number) => void
): void {
  ctx.save();
  ctx.translate(skeleton.headCenter.x, skeleton.headCenter.y);
  ctx.rotate(skeleton.headTilt);
  fn(skeleton.headRx, skeleton.headRy);
  ctx.restore();
}

export function drawHairCap(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  ramp: ToneRamp,
  outline: string,
  coverRatio: number = 0.42
): void {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, -ry * (1 - coverRatio), rx * 1.04, ry * (coverRatio + 0.28), 0, Math.PI, Math.PI * 2);
  ctx.quadraticCurveTo(rx * 1.04, -ry * (1 - coverRatio * 1.8), 0, -ry * (1 - coverRatio * 1.65));
  ctx.quadraticCurveTo(-rx * 1.04, -ry * (1 - coverRatio * 1.8), -rx * 1.04, -ry * (1 - coverRatio));
  ctx.closePath();
  ctx.fillStyle = ramp.base;
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = ramp.shadow;
  ctx.fillRect(rx * 0.25, -ry * 1.3, rx, ry * 1.6);
  ctx.beginPath();
  ctx.ellipse(-rx * 0.34, -ry * 0.68, rx * 0.38, ry * 0.16, -0.22, 0, Math.PI * 2);
  ctx.fillStyle = ramp.light;
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = outline;
  ctx.lineWidth = OUTLINE_W;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

export function drawMiniRibbonBow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  ramp: ToneRamp,
  outline: string,
  rot: number = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  ctx.fillStyle = ramp.base;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 0.75;
  ctx.lineJoin = 'round';
  for (let side = -1; side <= 1; side += 2) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(side * 1.8, -1.9, side * 3.4, -1.2, side * 3.1, 0.2);
    ctx.bezierCurveTo(side * 2.9, 1.5, side * 1.4, 1.4, 0, 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0.15, 0.85, 0, Math.PI * 2);
  ctx.fillStyle = ramp.light;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawHairFlower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  petalColor: string,
  centerColor: string,
  outline: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = petalColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 0.55;
  for (let i = 0; i < 5; i += 1) {
    const a = (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58, r * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2);
  ctx.fillStyle = centerColor;
  ctx.fill();
  ctx.restore();
}

export function drawBackHeadFill(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  ramp: ToneRamp,
  outline: string
): void {
  ctx.save();
  eggPath(ctx, 0, 0, rx * 1.03, ry * 1.02);
  ctx.fillStyle = ramp.base;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = ramp.shadow;
  ctx.beginPath();
  ctx.ellipse(rx * 0.3, ry * 0.35, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-rx * 0.18, -ry * 0.18, rx * 0.92, ry * 0.88, 0, 0, Math.PI * 2);
  ctx.fillStyle = ramp.base;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-rx * 0.3, -ry * 0.42, rx * 0.4, ry * 0.2, -0.3, 0, Math.PI * 2);
  ctx.fillStyle = ramp.light;
  ctx.fill();
  ctx.restore();
  eggPath(ctx, 0, 0, rx * 1.03, ry * 1.02);
  ctx.strokeStyle = outline;
  ctx.lineWidth = OUTLINE_W;
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// BATCH 1 CATALOG (HAIRSTYLES 1–10)
// ============================================================================
