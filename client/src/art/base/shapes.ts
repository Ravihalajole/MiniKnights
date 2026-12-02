// base/shapes.ts

import type { ToneRamp } from './palette';

export const OUTLINE_W = 1.15;

export function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
): void {
  const r = Math.max(0, Math.min(radius, w * 0.5, h * 0.5));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function eggPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number
): void {
  const topY = cy - ry;
  const botY = cy + ry;
  const midY = cy + ry * 0.14;
  ctx.beginPath();
  ctx.moveTo(cx, topY);
  ctx.bezierCurveTo(cx + rx * 0.84, topY, cx + rx, midY - ry * 0.42, cx + rx, midY);
  ctx.bezierCurveTo(cx + rx, botY - ry * 0.12, cx + rx * 0.66, botY, cx, botY);
  ctx.bezierCurveTo(cx - rx * 0.66, botY, cx - rx, botY - ry * 0.12, cx - rx, midY);
  ctx.bezierCurveTo(cx - rx, midY - ry * 0.42, cx - rx * 0.84, topY, cx, topY);
  ctx.closePath();
}

export function barrelPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  botY: number,
  topRx: number,
  bellyRx: number,
  botRx: number
): void {
  const h = botY - topY;
  const bellyY = topY + h * 0.62;
  ctx.beginPath();
  ctx.moveTo(cx - topRx, topY + 1.2);
  ctx.quadraticCurveTo(cx, topY - 1.2, cx + topRx, topY + 1.2);
  ctx.bezierCurveTo(
    cx + topRx + 0.8,
    topY + h * 0.28,
    cx + bellyRx,
    bellyY - 1.2,
    cx + bellyRx,
    bellyY
  );
  ctx.bezierCurveTo(
    cx + bellyRx,
    botY - 1.4,
    cx + botRx + 0.5,
    botY,
    cx + botRx * 0.72,
    botY
  );
  ctx.quadraticCurveTo(cx, botY + 1.3, cx - botRx * 0.72, botY);
  ctx.bezierCurveTo(
    cx - botRx - 0.5,
    botY,
    cx - bellyRx,
    botY - 1.4,
    cx - bellyRx,
    bellyY
  );
  ctx.bezierCurveTo(
    cx - bellyRx,
    bellyY - 1.2,
    cx - topRx - 0.8,
    topY + h * 0.28,
    cx - topRx,
    topY + 1.2
  );
  ctx.closePath();
}

export function drawCelEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  ramp: ToneRamp,
  outline: string,
  lineWidth: number = OUTLINE_W,
  rotation: number = 0
): void {
  ctx.save();
  ctx.translate(cx, cy);
  if (rotation !== 0) {
    ctx.rotate(rotation);
  }

  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = ramp.base;
  ctx.fill();

  ctx.save();
  ctx.clip();
  // Soft shadow crescent on lower-right
  ctx.beginPath();
  ctx.ellipse(rx * 0.26, ry * 0.34, rx * 0.95, ry * 0.88, 0, 0, Math.PI * 2);
  ctx.fillStyle = ramp.shadow;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-rx * 0.14, -ry * 0.16, rx * 0.92, ry * 0.86, 0, 0, Math.PI * 2);
  ctx.fillStyle = ramp.base;
  ctx.fill();

  // Soft highlight patch on upper-left
  ctx.beginPath();
  ctx.ellipse(-rx * 0.34, -ry * 0.36, rx * 0.42, ry * 0.3, -0.35, 0, Math.PI * 2);
  ctx.fillStyle = ramp.light;
  ctx.fill();
  ctx.restore();

  if (lineWidth > 0) {
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = outline;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCelRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  ramp: ToneRamp,
  outline: string,
  lineWidth: number = OUTLINE_W
): void {
  ctx.save();
  roundedRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = ramp.base;
  ctx.fill();

  ctx.save();
  ctx.clip();
  // Bottom/right shadow band
  ctx.fillStyle = ramp.shadow;
  ctx.fillRect(x, y + h * 0.68, w, h * 0.36);
  ctx.fillRect(x + w * 0.74, y, w * 0.3, h);
  // Top-left light strip
  ctx.fillStyle = ramp.light;
  ctx.fillRect(x, y, w * 0.68, Math.max(1.4, h * 0.2));
  ctx.restore();

  if (lineWidth > 0) {
    roundedRectPath(ctx, x, y, w, h, r);
    ctx.strokeStyle = outline;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCelCapsule(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  radius: number,
  ramp: ToneRamp,
  outline: string,
  lineWidth: number = OUTLINE_W
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);

  ctx.save();
  ctx.translate(x1, y1);
  ctx.rotate(angle);
  drawCelRoundedRect(ctx, -radius, -radius, len + radius * 2, radius * 2, radius, ramp, outline, lineWidth);
  ctx.restore();
}

export function drawCelEgg(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  ramp: ToneRamp,
  outline: string,
  lineWidth: number = OUTLINE_W
): void {
  ctx.save();
  eggPath(ctx, cx, cy, rx, ry);
  ctx.fillStyle = ramp.base;
  ctx.fill();

  ctx.save();
  ctx.clip();
  // Lower-right cel shadow crescent
  ctx.beginPath();
  ctx.ellipse(cx + rx * 0.22, cy + ry * 0.32, rx * 1.04, ry * 0.96, 0, 0, Math.PI * 2);
  ctx.fillStyle = ramp.shadow;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx - rx * 0.14, cy - ry * 0.18, rx * 0.96, ry * 0.9, 0, 0, Math.PI * 2);
  ctx.fillStyle = ramp.base;
  ctx.fill();

  // Upper-left matte highlight
  ctx.beginPath();
  ctx.ellipse(cx - rx * 0.34, cy - ry * 0.42, rx * 0.42, ry * 0.28, -0.4, 0, Math.PI * 2);
  ctx.fillStyle = ramp.light;
  ctx.fill();
  ctx.restore();

  if (lineWidth > 0) {
    eggPath(ctx, cx, cy, rx, ry);
    ctx.strokeStyle = outline;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCelBarrel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  botY: number,
  topRx: number,
  bellyRx: number,
  botRx: number,
  ramp: ToneRamp,
  outline: string,
  lineWidth: number = OUTLINE_W
): void {
  const h = botY - topY;
  ctx.save();
  barrelPath(ctx, cx, topY, botY, topRx, bellyRx, botRx);
  ctx.fillStyle = ramp.base;
  ctx.fill();

  ctx.save();
  ctx.clip();
  // Shadow along right edge and lower belly
  ctx.beginPath();
  ctx.ellipse(cx + bellyRx * 0.45, topY + h * 0.68, bellyRx * 1.1, h * 0.72, 0, 0, Math.PI * 2);
  ctx.fillStyle = ramp.shadow;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx - bellyRx * 0.18, topY + h * 0.35, bellyRx * 0.9, h * 0.62, 0, 0, Math.PI * 2);
  ctx.fillStyle = ramp.base;
  ctx.fill();

  // Soft upper-left light
  ctx.beginPath();
  ctx.ellipse(cx - bellyRx * 0.38, topY + h * 0.28, bellyRx * 0.36, h * 0.24, -0.25, 0, Math.PI * 2);
  ctx.fillStyle = ramp.light;
  ctx.fill();
  ctx.restore();

  if (lineWidth > 0) {
    barrelPath(ctx, cx, topY, botY, topRx, bellyRx, botRx);
    ctx.strokeStyle = outline;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.restore();
}
