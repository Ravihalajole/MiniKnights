import Phaser from 'phaser';
import { C } from './palette';
import { makeTexture, polygon, rect } from './pixel';

/**
 * White, tintable HUD glyphs. TouchControls tints them per action, so the
 * on-screen buttons need no text labels and stay readable at phone size.
 */
export const TOUCH_ICON_KEYS = [
  'icon_fire',
  'icon_dash',
  'icon_swap',
  'icon_grab',
  'icon_reload',
  'icon_skill',
] as const;

export type TouchIconKey = (typeof TOUCH_ICON_KEYS)[number];

const SIZE = 48;

function stroke(
  ctx: CanvasRenderingContext2D,
  points: number[][],
  width = 3,
  close = false,
): void {
  if (points.length < 2) return;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  const first = points[0] as number[];
  ctx.moveTo(first[0] as number, first[1] as number);
  for (let i = 1; i < points.length; i++) {
    const p = points[i] as number[];
    ctx.lineTo(p[0] as number, p[1] as number);
  }
  if (close) ctx.closePath();
  ctx.stroke();
}

export function generateIconTextures(scene: Phaser.Scene): void {
  makeTexture(scene, 'icon_fire', SIZE, SIZE, (ctx) => {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(24, 24, 12, 0, Math.PI * 2);
    ctx.stroke();
    rect(ctx, 22, 22, 4, 4, C.white);
    stroke(ctx, [[24, 4], [24, 11]], 3);
    stroke(ctx, [[24, 37], [24, 44]], 3);
    stroke(ctx, [[4, 24], [11, 24]], 3);
    stroke(ctx, [[37, 24], [44, 24]], 3);
  });

  makeTexture(scene, 'icon_dash', SIZE, SIZE, (ctx) => {
    stroke(ctx, [[12, 12], [25, 24], [12, 36]], 4);
    stroke(ctx, [[24, 12], [37, 24], [24, 36]], 4);
  });

  makeTexture(scene, 'icon_swap', SIZE, SIZE, (ctx) => {
    stroke(ctx, [[10, 17], [36, 17]], 3);
    stroke(ctx, [[29, 10], [36, 17], [29, 24]], 3);
    stroke(ctx, [[38, 31], [12, 31]], 3);
    stroke(ctx, [[19, 24], [12, 31], [19, 38]], 3);
  });

  makeTexture(scene, 'icon_grab', SIZE, SIZE, (ctx) => {
    stroke(ctx, [[12, 27], [12, 38], [36, 38], [36, 27]], 3);
    stroke(ctx, [[24, 7], [24, 27]], 3);
    stroke(ctx, [[17, 20], [24, 27], [31, 20]], 3);
  });

  makeTexture(scene, 'icon_reload', SIZE, SIZE, (ctx) => {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(24, 24, 12, -Math.PI * 0.75, Math.PI * 0.75);
    ctx.stroke();
    polygon(ctx, [[19, 11], [10, 13], [17, 21]], C.white);
  });

  makeTexture(scene, 'icon_skill', SIZE, SIZE, (ctx) => {
    polygon(
      ctx,
      [
        [24, 5],
        [28, 20],
        [43, 24],
        [28, 28],
        [24, 43],
        [20, 28],
        [5, 24],
        [20, 20],
      ],
      C.white,
    );
    rect(ctx, 22, 22, 4, 4, C.white);
  });
}
