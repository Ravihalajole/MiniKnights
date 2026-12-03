// base/outfitDetails.ts — outfit renderer registry, types and shared helpers
//
// The detailed outfit catalogs live in shared/src/character.ts. These modules
// only own the canvas renderers, keyed by each entry's patternId.

import type { OutfitDef } from '@shared';
import type { CharacterPalette, ToneRamp } from './palette';
import type { Dir } from './pose';
import {
  OUTLINE_W,
  barrelPath,
  drawCelBarrel,
  drawCelCapsule,
  drawCelEllipse,
  drawCelRoundedRect,
  roundedRectPath,
} from './shapes';
import type { Skeleton } from './skeleton';

export interface DetailedOutfitDef extends OutfitDef {
  readonly patternId: string;
  readonly secondary?: ToneRamp;
  readonly legRamp?: ToneRamp;
}

export interface OutfitRenderer {
  /** Drawn over legs/feet (pants, cargos, skirts, joggers, boots, leg cuffs). */
  readonly drawLegs?: (
    ctx: CanvasRenderingContext2D,
    skeleton: Skeleton,
    outfit: DetailedOutfitDef,
    palette: CharacterPalette,
    dir: Dir
  ) => void;
  /** Drawn for torso & arms/cuffs (jackets, sweaters, hoodies, capes, collars, pockets). */
  readonly drawTorsoAndArms: (
    ctx: CanvasRenderingContext2D,
    skeleton: Skeleton,
    outfit: DetailedOutfitDef,
    palette: CharacterPalette,
    dir: Dir
  ) => void;
}

const OUTFIT_RENDERERS = new Map<string, OutfitRenderer>();

export function registerOutfitRenderer(patternId: string, renderer: OutfitRenderer): void {
  OUTFIT_RENDERERS.set(patternId, renderer);
}

export function getOutfitRenderer(patternId: string | undefined): OutfitRenderer | undefined {
  return patternId === undefined ? undefined : OUTFIT_RENDERERS.get(patternId);
}

// ============================================================================
// SHARED DETERMINISTIC OUTFIT HELPERS
// ============================================================================

export function withOutfitTorso(
  ctx: CanvasRenderingContext2D,
  skeleton: Skeleton,
  fn: (cx: number, topY: number, botY: number, topRx: number, bellyRx: number, botRx: number) => void
): void {
  const cx = skeleton.torsoCenter.x;
  const topY = skeleton.torsoTop.y;
  const botY = skeleton.torsoBottom.y;
  ctx.save();
  ctx.translate(cx, skeleton.torsoCenter.y);
  ctx.rotate(skeleton.torsoTilt);
  ctx.translate(-cx, -skeleton.torsoCenter.y);
  fn(cx, topY, botY, skeleton.torsoTopRx, skeleton.torsoBellyRx, skeleton.torsoBottomRx);
  ctx.restore();
}

export function clipOutfitTorso(
  ctx: CanvasRenderingContext2D,
  skeleton: Skeleton,
  fn: (cx: number, topY: number, botY: number, bellyRx: number) => void
): void {
  const cx = skeleton.torsoCenter.x;
  const topY = skeleton.torsoTop.y;
  const botY = skeleton.torsoBottom.y;
  ctx.save();
  ctx.translate(cx, skeleton.torsoCenter.y);
  ctx.rotate(skeleton.torsoTilt);
  ctx.translate(-cx, -skeleton.torsoCenter.y);
  barrelPath(
    ctx,
    cx,
    topY,
    botY,
    skeleton.torsoTopRx,
    skeleton.torsoBellyRx,
    skeleton.torsoBottomRx
  );
  ctx.clip();
  fn(cx, topY, botY, skeleton.torsoBellyRx);
  ctx.restore();
}

export function drawOutfitPantsLeg(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  footX: number,
  footY: number,
  legLenRatio: number,
  thickness: number,
  ramp: ToneRamp,
  outline: string,
  shoeRamp?: ToneRamp
): void {
  const endX = hipX + (footX - hipX) * legLenRatio;
  const endY = hipY + (footY - 1.6 - hipY) * legLenRatio;
  drawCelCapsule(ctx, hipX, hipY - 0.4, endX, endY, thickness, ramp, outline, 0.95);
  if (shoeRamp !== undefined) {
    drawCelEllipse(ctx, footX, footY - 1.5, thickness + 0.4, 1.55, shoeRamp, outline, 0.9);
  }
}

export function drawOutfitArmSleeve(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  hx: number,
  hy: number,
  sleeveLenRatio: number,
  thickness: number,
  ramp: ToneRamp,
  outline: string,
  cuffRamp?: ToneRamp
): void {
  const ex = sx + (hx - sx) * sleeveLenRatio;
  const ey = sy + (hy - sy) * sleeveLenRatio;
  drawCelCapsule(ctx, sx, sy, ex, ey, thickness, ramp, outline, 0.95);
  if (cuffRamp !== undefined) {
    drawCelEllipse(ctx, ex, ey, thickness + 0.15, thickness * 0.75, cuffRamp, outline, 0.8);
  }
}

/** Narrow an outfit with a renderer id; returns null for the built-in kinds. */
export function asDetailedOutfit(outfit: OutfitDef): DetailedOutfitDef | null {
  if (outfit.patternId === undefined) return null;
  return outfit as DetailedOutfitDef;
}
