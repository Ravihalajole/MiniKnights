// base/backDetails.ts — Core Back Extension Architecture + Batch 1 (Backpacks 1–10)

import type { BackDef } from '@shared';
import type { CharacterPalette, ToneRamp } from './palette';
import type { Dir } from './pose';
import {
  OUTLINE_W,
  drawCelCapsule,
  drawCelEllipse,
  drawCelRoundedRect,
  roundedRectPath,
} from './shapes';
import type { Skeleton } from './skeleton';

export interface DetailedBackDef extends BackDef {
  readonly patternId: string;
  readonly secondary?: ToneRamp;
}

export type BackRenderer = (
  ctx: CanvasRenderingContext2D,
  skeleton: Skeleton,
  back: DetailedBackDef,
  palette: CharacterPalette,
  dir: Dir
) => void;

const BACK_RENDERERS = new Map<string, BackRenderer>();

export function registerBackRenderer(patternId: string, renderer: BackRenderer): void {
  BACK_RENDERERS.set(patternId, renderer);
}

export function getBackRenderer(patternId: string | undefined): BackRenderer | undefined {
  return patternId === undefined ? undefined : BACK_RENDERERS.get(patternId);
}

export function asDetailedBack(back: BackDef): DetailedBackDef | null {
  if (back.patternId === undefined) return null;
  return back as DetailedBackDef;
}

// ============================================================================
// SHARED DETERMINISTIC BACKPACK HELPERS
// ============================================================================

export function withBackTransform(
  ctx: CanvasRenderingContext2D,
  skeleton: Skeleton,
  fn: (ax: number, ay: number) => void
): void {
  const { x: ax, y: ay } = skeleton.backAnchor;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(skeleton.torsoTilt * 0.65);
  fn(0, 0);
  ctx.restore();
}

export function drawMiniHeartBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  fill: string,
  outline: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 1.4);
  ctx.bezierCurveTo(-1.8, 0.2, -1.9, -1.3, -0.75, -1.3);
  ctx.bezierCurveTo(-0.2, -1.3, 0, -0.8, 0, -0.55);
  ctx.bezierCurveTo(0, -0.8, 0.2, -1.3, 0.75, -1.3);
  ctx.bezierCurveTo(1.9, -1.3, 1.8, 0.2, 0, 1.4);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 0.55;
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// BATCH 1 CATALOG (BACKPACKS 1–10)
// ============================================================================
