// Face pattern registry and shared face helpers.

import type { FaceDef } from '@shared';
import type { CharacterPalette } from './palette';
import type { Dir } from './pose';
import type { Skeleton } from './skeleton';

export interface DetailedFaceDef extends FaceDef {
  readonly patternId: string;
  readonly secondary?: string;
}

export type FaceRenderer = (
  ctx: CanvasRenderingContext2D,
  skeleton: Skeleton,
  face: DetailedFaceDef,
  palette: CharacterPalette,
  dir: Dir
) => void;

const FACE_RENDERERS = new Map<string, FaceRenderer>();

export function registerFaceRenderer(patternId: string, renderer: FaceRenderer): void {
  FACE_RENDERERS.set(patternId, renderer);
}

export function getFaceRenderer(patternId: string | undefined): FaceRenderer | undefined {
  return patternId === undefined ? undefined : FACE_RENDERERS.get(patternId);
}

export function asDetailedFace(face: FaceDef): DetailedFaceDef | null {
  if (face.patternId === undefined) return null;
  return face as DetailedFaceDef;
}

// ============================================================================
// SHARED DETERMINISTIC FACE HELPERS
// ============================================================================

export function withFaceTransform(
  ctx: CanvasRenderingContext2D,
  skeleton: Skeleton,
  dir: Dir,
  fn: (isSide: boolean) => void
): void {
  if (dir === 'up') {
    return;
  }
  const isSide = dir === 'side';
  ctx.save();
  ctx.translate(skeleton.headCenter.x, skeleton.headCenter.y);
  ctx.rotate(skeleton.headTilt);
  ctx.translate(isSide ? 4.2 : 0, 1.2);
  fn(isSide);
  ctx.restore();
}

export function drawBlushOvals(
  ctx: CanvasRenderingContext2D,
  isSide: boolean,
  color: string,
  y: number = 1.6,
  rx: number = 1.9,
  ry: number = 1.0,
  alpha: number = 0.72
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  if (isSide) {
    ctx.beginPath();
    ctx.ellipse(-1.4, y, rx * 0.9, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.ellipse(-5.5, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.ellipse(5.5, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawMiniHeart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  color: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 1.3);
  ctx.bezierCurveTo(-1.8, 0.2, -1.9, -1.3, -0.75, -1.3);
  ctx.bezierCurveTo(-0.2, -1.3, 0, -0.8, 0, -0.55);
  ctx.bezierCurveTo(0, -0.8, 0.2, -1.3, 0.75, -1.3);
  ctx.bezierCurveTo(1.9, -1.3, 1.8, 0.2, 0, 1.3);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function drawSparkleFour(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.quadraticCurveTo(0, 0, 0, r);
  ctx.quadraticCurveTo(0, 0, -r, 0);
  ctx.quadraticCurveTo(0, 0, 0, -r);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}
