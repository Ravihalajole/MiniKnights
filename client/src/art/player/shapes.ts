/**
 * Primitive shapes for the player art.
 *
 * Everything here is plain Canvas 2D — no Phaser, no game types — so the rig
 * and the outfit modules can be rendered outside the game for review.
 */
import { css } from '../palette';

export interface Pt {
  x: number;
  y: number;
}

export interface Range {
  a: Pt;
  b: Pt;
  c: Pt;
}

export const GROUND = 58;
export const CX = 32;

export function pt(x: number, y: number): Pt {
  return { x, y };
}

/* ------------------------------------------------------------------ */
/* Primitive shapes (kept local so the drawing code has no Phaser dep)  */
/* ------------------------------------------------------------------ */

export function rr(
  ctx: CanvasRenderingContext2D,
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

export function ell(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: number,
  alpha = 1,
  rot = 0,
): void {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = css(color);
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.max(0.4, rx), Math.max(0.4, ry), rot, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function poly(
  ctx: CanvasRenderingContext2D,
  points: Pt[],
  color: number,
  alpha = 1,
): void {
  if (points.length < 3) return;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = css(color);
  ctx.beginPath();
  ctx.moveTo(points[0]!.x, points[0]!.y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i]!.x, points[i]!.y);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** Round-capped polyline, used for every limb. */
export function seg(
  ctx: CanvasRenderingContext2D,
  points: Pt[],
  width: number,
  color: number,
  alpha = 1,
): void {
  if (points.length < 2) return;
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = css(color);
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(points[0]!.x, points[0]!.y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i]!.x, points[i]!.y);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** A limb with a dark inner rim so overlapping parts stay legible. */
export function limb(
  ctx: CanvasRenderingContext2D,
  points: Pt[],
  width: number,
  color: number,
  rim: number,
): void {
  if (points.length < 2) return;
  seg(ctx, points, width + 1.3, rim);
  seg(ctx, points, width, color);
}

/** Tapered capsule between two joints, for sleeves, robes and capes. */
export function taper(
  ctx: CanvasRenderingContext2D,
  a: Pt,
  ra: number,
  b: Pt,
  rb: number,
  color: number,
  alpha = 1,
): void {
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = css(color);
  ctx.beginPath();
  ctx.arc(a.x, a.y, Math.max(0.3, ra), ang + Math.PI / 2, ang - Math.PI / 2);
  ctx.arc(b.x, b.y, Math.max(0.3, rb), ang - Math.PI / 2, ang + Math.PI / 2);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** Soft highlight smear that keeps the material reading as rounded. */
export function gleam(
  ctx: CanvasRenderingContext2D,
  a: Pt,
  b: Pt,
  width: number,
  color: number,
  alpha = 0.5,
): void {
  seg(ctx, [a, b], width, color, alpha);
}

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
