// base/accessoryDetails.ts — Core Accessory Extension Architecture + Batch 1 (Accessories 1–10)

import type { AccessoryDef, CosmeticDef } from '@shared';
import type { CharacterPalette, ToneRamp } from './palette';
import type { Dir } from './pose';
import {
  OUTLINE_W,
  drawCelCapsule,
  drawCelEllipse,
  drawCelRoundedRect,
} from './shapes';
import type { Skeleton } from './skeleton';

export interface DetailedAccessoryDef extends CosmeticDef {
  readonly patternId: string;
  readonly primary: ToneRamp;
  readonly accent: ToneRamp;
  readonly secondary?: ToneRamp;
}

export interface AccessoryRenderer {
  /** Drawn behind the torso/head (e.g. scarf tail, back of waist floatie). */
  readonly drawBack?: (
    ctx: CanvasRenderingContext2D,
    skeleton: Skeleton,
    acc: DetailedAccessoryDef,
    palette: CharacterPalette,
    dir: Dir
  ) => void;
  /** Drawn over the head/face/torso (front accessory layer). */
  readonly drawFront: (
    ctx: CanvasRenderingContext2D,
    skeleton: Skeleton,
    acc: DetailedAccessoryDef,
    palette: CharacterPalette,
    dir: Dir
  ) => void;
}

const ACCESSORY_RENDERERS = new Map<string, AccessoryRenderer>();

export function registerAccessoryRenderer(
  patternId: string,
  renderer: AccessoryRenderer
): void {
  ACCESSORY_RENDERERS.set(patternId, renderer);
}

export function getAccessoryRenderer(patternId: string | undefined): AccessoryRenderer | undefined {
  return patternId === undefined ? undefined : ACCESSORY_RENDERERS.get(patternId);
}

export function asDetailedAccessory(acc: AccessoryDef): DetailedAccessoryDef | null {
  if (acc.patternId === undefined) return null;
  return acc as DetailedAccessoryDef;
}

// ============================================================================
// SHARED DETERMINISTIC ACCESSORY HELPERS
// ============================================================================

export function withAccHeadTransform(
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

export function withAccTorsoTransform(
  ctx: CanvasRenderingContext2D,
  skeleton: Skeleton,
  fn: (cx: number, topY: number, botY: number, bellyRx: number) => void
): void {
  const cx = skeleton.torsoCenter.x;
  ctx.save();
  ctx.translate(cx, skeleton.torsoCenter.y);
  ctx.rotate(skeleton.torsoTilt);
  ctx.translate(-cx, -skeleton.torsoCenter.y);
  fn(cx, skeleton.torsoTop.y, skeleton.torsoBottom.y, skeleton.torsoBellyRx);
  ctx.restore();
}

export function drawStarClip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  outline: string,
  rot: number = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.48;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 0.65;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

export function drawDaisy(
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
  ctx.lineWidth = 0.5;
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI * 2) / 6;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.45, r * 0.28, a, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = centerColor;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// BATCH 1 CATALOG (ACCESSORIES 1–10)
// ============================================================================
