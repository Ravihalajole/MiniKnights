import Phaser from 'phaser';
import { Rng } from '@shared';
import { C } from './palette';
import { ellipse, line, makeTexture, noise, rect, polygon, shade } from './pixel';

export const TILE_KEYS = {
  floor: ['tile_floor_0', 'tile_floor_1', 'tile_floor_2'],
  wall: ['tile_wall_0', 'tile_wall_1', 'tile_wall_2'],
  lava: ['tile_lava_0', 'tile_lava_1'],
  bush: ['tile_bush_0', 'tile_bush_1'],
  spike: ['tile_spike_0', 'tile_spike_1'],
  teleport: ['tile_teleport_0', 'tile_teleport_1'],
} as const;

export function generateTileTextures(scene: Phaser.Scene): void {
  const rng = new Rng('foundry-tiles');

  for (let i = 0; i < 3; i++) {
    makeTexture(scene, `tile_floor_${i}`, 32, 32, (ctx) => {
      rect(ctx, 0, 0, 32, 32, 0x2e343d);
      noise(ctx, 0, 0, 32, 32, C.stone, 0.05, rng.float.bind(rng), 0.8);
      noise(ctx, 0, 0, 32, 32, 0x1f2329, 0.045, rng.float.bind(rng));
      if (i === 1) {
        line(ctx, 3, 26, 12, 18, C.slate, 1, 0.7);
        line(ctx, 12, 18, 15, 19, C.slate, 1, 0.7);
      }
      if (i === 2) {
        rect(ctx, 22, 6, 3, 2, C.stoneLit, 0.35);
        rect(ctx, 8, 9, 2, 2, C.stoneLit, 0.25);
      }
      // inner shadow so tile seams read as stone slabs
      rect(ctx, 0, 0, 32, 1, C.void, 0.18);
      rect(ctx, 0, 31, 32, 1, C.void, 0.18);
      rect(ctx, 31, 0, 1, 32, C.void, 0.12);
    });
  }

  for (let i = 0; i < 3; i++) {
    makeTexture(scene, `tile_wall_${i}`, 32, 32, (ctx) => {
      rect(ctx, 0, 0, 32, 32, 0x1b1e24);
      rect(ctx, 0, 0, 32, 9, C.stone);
      rect(ctx, 0, 0, 32, 2, C.stoneLit);
      rect(ctx, 0, 9, 32, 2, C.void, 0.5);
      // brick courses
      for (let y = 13; y < 30; y += 8) {
        rect(ctx, 0, y, 32, 1, C.void, 0.35);
        const off = ((y / 8) | 0) % 2 === 0 ? 0 : 8;
        rect(ctx, off + 8, y, 1, 7, C.void, 0.25);
        rect(ctx, off + 24, y, 1, 7, C.void, 0.25);
      }
      noise(ctx, 0, 10, 32, 22, C.stone, 0.04, rng.float.bind(rng), 0.5);
      if (i === 2) {
        line(ctx, 6, 14, 10, 22, C.void, 1, 0.5);
        line(ctx, 10, 22, 9, 29, C.void, 1, 0.5);
      }
      rect(ctx, 0, 30, 32, 2, C.void, 0.45);
    });
  }

  for (let f = 0; f < 2; f++) {
    makeTexture(scene, `tile_lava_${f}`, 32, 32, (ctx) => {
      rect(ctx, 0, 0, 32, 32, 0x7a1f14);
      noise(ctx, 0, 0, 32, 32, C.lava, 0.22, rng.float.bind(rng), 0.85);
      noise(ctx, 0, 0, 32, 32, C.ember, 0.12, rng.float.bind(rng), 0.9);
      for (let i = 0; i < 4; i++) {
        const x = rng.int(2, 27);
        const y = rng.int(2, 27);
        rect(ctx, x + (f === 0 ? 0 : 2), y, rng.int(2, 5), 1, C.gold, 0.8);
      }
      rect(ctx, 0, 0, 32, 1, C.ember, 0.5);
    });
  }

  makeTexture(scene, 'tile_chasm', 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, 0x05070b);
    rect(ctx, 0, 0, 32, 3, C.void);
    rect(ctx, 0, 0, 3, 32, C.void);
    rect(ctx, 0, 29, 32, 3, C.slate, 0.5);
    noise(ctx, 4, 4, 24, 24, 0x000000, 0.2, rng.float.bind(rng));
  });

  for (let f = 0; f < 2; f++) {
    makeTexture(scene, `tile_bush_${f}`, 32, 32, (ctx) => {
      ellipse(ctx, 16, 20, 14, 10, C.moss);
      ellipse(ctx, 10, 18, 7, 6, C.moss);
      ellipse(ctx, 22, 18, 8, 7, C.moss);
      ellipse(ctx, 16 + (f ? 1 : 0), 15, 9, 7, C.leaf);
      ellipse(ctx, 11, 20, 5, 4, C.leaf);
      ellipse(ctx, 22, 21, 5, 4, C.leaf);
      rect(ctx, 6, 26, 20, 2, C.void, 0.25);
      noise(ctx, 5, 10, 22, 15, C.moss, 0.08, rng.float.bind(rng));
    });
  }

  makeTexture(scene, 'tile_spike_0', 32, 32, (ctx) => {
    rect(ctx, 2, 2, 28, 28, C.slate);
    rect(ctx, 2, 2, 28, 2, C.steel);
    for (let i = 0; i < 4; i++) {
      const x = 4 + i * 7;
      polygon(ctx, [[x, 26], [x + 3, 8], [x + 6, 26]], C.silver);
      polygon(ctx, [[x + 1, 25], [x + 3, 12], [x + 4, 25]], C.bone);
    }
  });
  makeTexture(scene, 'tile_spike_1', 32, 32, (ctx) => {
    rect(ctx, 2, 2, 28, 28, C.slate);
    rect(ctx, 2, 2, 28, 2, C.steel);
    for (let i = 0; i < 4; i++) {
      const x = 4 + i * 7;
      rect(ctx, x, 18, 6, 3, C.void);
      rect(ctx, x + 1, 21, 4, 2, C.steel, 0.6);
    }
  });

  makeTexture(scene, 'tile_pad', 32, 32, (ctx) => {
    rect(ctx, 3, 3, 26, 26, C.ink);
    ellipse(ctx, 16, 16, 13, 13, C.stone);
    ellipse(ctx, 16, 16, 10, 10, C.ink);
    polygon(ctx, [[16, 6], [23, 16], [18, 16], [18, 25], [14, 25], [14, 16], [9, 16]], C.ice);
    ellipse(ctx, 16, 16, 3, 3, C.white);
  });

  for (let f = 0; f < 2; f++) {
    makeTexture(scene, `tile_teleport_${f}`, 32, 32, (ctx) => {
      rect(ctx, 2, 2, 28, 28, C.ink);
      ellipse(ctx, 16, 16, 13, 13, C.arcane, 0.35);
      ellipse(ctx, 16, 16, 10 + (f ? 1 : 0), 10 + (f ? 1 : 0), C.arcane, 0.7);
      ellipse(ctx, 16, 16, 7, 7, C.ink);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + (f ? 0.3 : 0);
        rect(ctx, 16 + Math.cos(a) * 11, 16 + Math.sin(a) * 11, 2, 2, C.ice);
      }
      ellipse(ctx, 16, 16, 3, 3, C.ice);
    });
  }

  makeTexture(scene, 'tile_door', 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, C.stone);
    rect(ctx, 3, 3, 26, 26, C.steel);
    for (let i = 0; i < 4; i++) rect(ctx, 6 + i * 6, 5, 3, 22, C.slate);
    rect(ctx, 4, 15, 24, 2, C.gold, 0.8);
    shade(ctx, 0, 26, 32, 6, 0.3);
  });
}
