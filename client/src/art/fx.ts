import Phaser from 'phaser';
import { VIEW_H, VIEW_W } from '@shared';
import { C, rgba } from './palette';
import { ellipse, makeTexture, radial, rect } from './pixel';

export function generateFxTextures(scene: Phaser.Scene): void {
  makeTexture(scene, 'fx_glow', 128, 128, (ctx) => {
    radial(ctx, 64, 64, 64, rgba(C.white, 1), rgba(C.white, 0));
  });

  makeTexture(scene, 'fx_flash', 64, 64, (ctx) => {
    radial(ctx, 32, 32, 32, rgba(C.white, 0.9), rgba(C.gold, 0));
  });

  makeTexture(scene, 'fx_spark', 4, 4, (ctx) => {
    rect(ctx, 1, 0, 2, 4, C.white);
    rect(ctx, 0, 1, 4, 2, C.white);
    rect(ctx, 1, 1, 2, 2, C.gold);
  });

  makeTexture(scene, 'fx_pixel', 2, 2, (ctx) => {
    rect(ctx, 0, 0, 2, 2, C.white);
  });

  makeTexture(scene, 'fx_smoke', 24, 24, (ctx) => {
    radial(ctx, 12, 12, 12, rgba(C.silver, 0.8), rgba(C.silver, 0));
  });

  makeTexture(scene, 'fx_ring', 64, 64, (ctx) => {
    ctx.strokeStyle = rgba(C.white, 1);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(32, 32, 27, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = rgba(C.gold, 0.6);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(32, 32, 22, 0, Math.PI * 2);
    ctx.stroke();
  });

  makeTexture(scene, 'fx_casing', 5, 3, (ctx) => {
    rect(ctx, 0, 0, 5, 3, C.gold);
    rect(ctx, 1, 1, 3, 1, C.white, 0.7);
    rect(ctx, 0, 0, 1, 3, C.rust);
  });

  makeTexture(scene, 'fx_shadow', 32, 12, (ctx) => {
    ellipse(ctx, 16, 6, 12, 4, C.void, 0.35);
  });

  makeTexture(scene, 'fx_dot', 8, 8, (ctx) => {
    ellipse(ctx, 4, 4, 3, 3, C.white);
  });

  makeTexture(
    scene,
    'fx_vignette',
    VIEW_W,
    VIEW_H,
    (ctx) => {
      const g = ctx.createRadialGradient(
        VIEW_W / 2,
        VIEW_H / 2,
        VIEW_H * 0.3,
        VIEW_W / 2,
        VIEW_H / 2,
        VIEW_H * 0.78,
      );
      g.addColorStop(0, rgba(C.blood, 0));
      g.addColorStop(0.62, rgba(C.blood, 0.14));
      g.addColorStop(1, rgba(C.blood, 0.9));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    },
    // A smooth full-screen gradient does not need the 2× supersampling stage;
    // forging it at 1× avoids a ~30 MB temporary canvas at boot.
    { artScale: 1, superSample: 1 },
  );

  makeTexture(scene, 'fx_bullet', 10, 4, (ctx) => {
    rect(ctx, 0, 1, 8, 2, C.white);
    rect(ctx, 6, 0, 4, 4, C.gold);
  });
}
