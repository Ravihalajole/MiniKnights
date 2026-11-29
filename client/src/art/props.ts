import Phaser from 'phaser';
import { Rng } from '@shared';
import { C } from './palette';
import { ellipse, line, makeTexture, noise, rect, polygon, shade } from './pixel';

export function generatePropTextures(scene: Phaser.Scene): void {
  const rng = new Rng('foundry-props');

  for (let d = 0; d < 3; d++) {
    makeTexture(scene, `crate_${d}`, 32, 32, (ctx) => {
      rect(ctx, 1, 2, 30, 29, C.void, 0.5);
      rect(ctx, 2, 2, 28, 28, C.wood);
      rect(ctx, 3, 3, 26, 4, C.woodLit);
      rect(ctx, 3, 25, 26, 4, 0x5a351e);
      for (let i = 0; i < 3; i++) rect(ctx, 3, 8 + i * 6, 26, 1, 0x5a351e, 0.8);
      rect(ctx, 4, 4, 2, 24, C.silver, 0.7);
      rect(ctx, 26, 4, 2, 24, C.silver, 0.7);
      rect(ctx, 4, 4, 24, 2, C.silver, 0.7);
      rect(ctx, 4, 26, 24, 2, C.silver, 0.7);
      for (const [x, y] of [[5, 5], [25, 5], [5, 25], [25, 25]] as [number, number][]) {
        rect(ctx, x, y, 2, 2, C.gold);
      }
      if (d >= 1) {
        line(ctx, 9, 6, 13, 16, C.void, 1, 0.7);
        line(ctx, 13, 16, 11, 24, C.void, 1, 0.7);
      }
      if (d >= 2) {
        line(ctx, 20, 7, 17, 14, C.void, 2, 0.8);
        polygon(ctx, [[18, 22], [24, 20], [26, 26], [21, 28]], 0x3a2415);
        noise(ctx, 18, 18, 9, 9, C.void, 0.15, rng.float.bind(rng), 0.6);
      }
    });
  }

  for (let d = 0; d < 2; d++) {
    makeTexture(scene, `barrel_${d}`, 32, 32, (ctx) => {
      rect(ctx, 3, 3, 26, 27, C.void, 0.5);
      rect(ctx, 4, 3, 24, 26, C.rust);
      ellipse(ctx, 16, 5, 12, 4, C.ember);
      ellipse(ctx, 16, 5, 9, 2, 0x7a2a14);
      rect(ctx, 4, 9, 24, 3, C.slate);
      rect(ctx, 4, 22, 24, 3, C.slate);
      rect(ctx, 4, 13, 24, 8, C.gold, 0.9);
      for (let i = 0; i < 3; i++) polygon(ctx, [[7 + i * 8, 20], [10 + i * 8, 14], [12 + i * 8, 20]], C.void, 0.8);
      rect(ctx, 5, 4, 3, 24, C.ember, 0.5);
      if (d === 1) {
        line(ctx, 8, 7, 14, 19, C.void, 1, 0.6);
        ellipse(ctx, 24, 13, 3, 2, C.void, 0.6);
      }
    });
  }

  for (let d = 0; d < 3; d++) {
    makeTexture(scene, `pillar_${d}`, 64, 64, (ctx) => {
      rect(ctx, 6, 14, 52, 44, C.void, 0.5);
      rect(ctx, 8, 12, 48, 46, C.stone);
      rect(ctx, 8, 12, 48, 8, C.stoneLit);
      rect(ctx, 4, 8, 56, 8, C.slate);
      rect(ctx, 4, 8, 56, 2, C.silver, 0.5);
      rect(ctx, 8, 52, 48, 8, C.ink);
      for (let y = 22; y < 50; y += 7) rect(ctx, 9, y, 46, 1, C.void, 0.25);
      rect(ctx, 14, 16, 2, 34, C.steel, 0.35);
      if (d >= 1) {
        line(ctx, 20, 18, 26, 30, C.void, 2, 0.6);
        line(ctx, 26, 30, 23, 42, C.void, 2, 0.6);
      }
      if (d >= 2) {
        line(ctx, 40, 16, 36, 28, C.void, 2, 0.7);
        polygon(ctx, [[38, 38], [47, 34], [50, 43], [42, 48]], 0x2a2e33);
        noise(ctx, 30, 30, 18, 16, C.void, 0.12, rng.float.bind(rng), 0.7);
      }
    });
  }

  makeTexture(scene, 'dummy', 32, 32, (ctx) => {
    rect(ctx, 14, 18, 4, 13, C.wood);
    rect(ctx, 8, 26, 16, 3, C.woodLit);
    ellipse(ctx, 16, 14, 11, 10, C.sand);
    ellipse(ctx, 16, 14, 8, 7, C.bone, 0.35);
    ellipse(ctx, 16, 14, 5, 4, C.blood, 0.8);
    ellipse(ctx, 16, 14, 2, 2, C.bone);
    rect(ctx, 4, 12, 24, 2, C.woodLit);
    rect(ctx, 13, 2, 6, 6, C.sand);
    rect(ctx, 14, 3, 4, 2, C.blood, 0.8);
    rect(ctx, 12, 1, 8, 1, C.woodLit);
  });

  for (let f = 0; f < 2; f++) {
    makeTexture(scene, `torch_${f}`, 32, 32, (ctx) => {
      rect(ctx, 14, 16, 4, 14, C.wood);
      rect(ctx, 13, 15, 6, 3, C.steel);
      rect(ctx, 12, 20, 8, 2, C.slate);
      ellipse(ctx, 16, 12 + (f ? 1 : 0), 5, 7, C.ember);
      ellipse(ctx, 16, 11 + (f ? 1 : 0), 3, 5, C.gold);
      ellipse(ctx, 16, 12 + (f ? 1 : 0), 1.5, 3, C.white);
      ellipse(ctx, 16, 15, 7, 4, C.ember, 0.2);
    });
  }

  makeTexture(scene, 'pickup_health', 16, 16, (ctx) => {
    rect(ctx, 2, 2, 12, 12, C.ink, 0.9);
    rect(ctx, 3, 3, 10, 10, C.bone);
    rect(ctx, 6, 4, 4, 8, C.blood);
    rect(ctx, 4, 6, 8, 4, C.blood);
    rect(ctx, 6, 4, 4, 1, C.white, 0.8);
  });

  makeTexture(scene, 'pickup_ammo', 16, 16, (ctx) => {
    rect(ctx, 2, 2, 12, 12, C.ink, 0.9);
    rect(ctx, 3, 3, 10, 10, C.steel);
    rect(ctx, 5, 5, 2, 6, C.gold);
    rect(ctx, 8, 5, 2, 6, C.gold);
    rect(ctx, 11, 5, 1, 6, C.silver);
    rect(ctx, 3, 3, 10, 1, C.bone, 0.7);
  });

  makeTexture(scene, 'pickup_gold', 16, 16, (ctx) => {
    ellipse(ctx, 8, 8, 6, 6, C.gold);
    ellipse(ctx, 8, 8, 4, 4, 0xd99b21);
    rect(ctx, 7, 5, 2, 6, C.white, 0.6);
    rect(ctx, 5, 7, 6, 2, C.white, 0.6);
  });

  makeTexture(scene, 'chest', 32, 24, (ctx) => {
    rect(ctx, 2, 6, 28, 16, C.wood);
    rect(ctx, 2, 6, 28, 5, C.woodLit);
    rect(ctx, 2, 10, 28, 2, C.gold);
    rect(ctx, 14, 9, 4, 6, C.gold);
    rect(ctx, 15, 11, 2, 2, C.void);
    rect(ctx, 3, 17, 26, 1, 0x5a351e);
  });
}
