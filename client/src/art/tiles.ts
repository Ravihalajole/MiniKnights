import Phaser from 'phaser';
import { Rng } from '@shared';
import { C, darken, lighten } from './palette';
import { ellipse, line, makeTexture, noise, rect, polygon, roundRect, vGradient } from './pixel';

export const TILE_KEYS = {
  floor: ['tile_floor_0', 'tile_floor_1', 'tile_floor_2'],
  wall: ['tile_wall_0', 'tile_wall_1', 'tile_wall_2'],
  lava: ['tile_lava_0', 'tile_lava_1'],
  bush: ['tile_bush_0', 'tile_bush_1'],
  spike: ['tile_spike_0', 'tile_spike_1'],
  teleport: ['tile_teleport_0', 'tile_teleport_1'],
} as const;

/** Modernised foundry tiles: beveled plates, soft AO and brighter accents. */
export function generateTileTextures(scene: Phaser.Scene): void {
  const rng = new Rng('foundry-tiles');

  for (let i = 0; i < 3; i++) {
    makeTexture(scene, `tile_floor_${i}`, 32, 32, (ctx) => {
      rect(ctx, 0, 0, 32, 32, 0x252c37);
      vGradient(ctx, 1, 1, 30, 30, 3, 0x333b48, 0x272e39);
      // Bevel: lit top/left, shaded bottom/right.
      rect(ctx, 2, 1, 28, 1, C.stoneLit, 0.65);
      rect(ctx, 1, 2, 1, 27, C.stoneLit, 0.45);
      rect(ctx, 2, 30, 28, 1, C.void, 0.5);
      rect(ctx, 30, 2, 1, 27, C.void, 0.45);
      // Corner rivets.
      for (const [x, y] of [[3, 3], [26, 3], [3, 26], [26, 26]] as [number, number][]) {
        rect(ctx, x, y, 3, 3, darken(C.stoneLit, 0.15));
        rect(ctx, x, y, 1, 1, C.silver, 0.8);
      }
      if (i === 0) {
        // Subtle center seam.
        rect(ctx, 15, 8, 2, 16, C.void, 0.18);
        rect(ctx, 16, 9, 1, 14, C.stoneLit, 0.2);
      } else if (i === 1) {
        // Vent grate.
        for (let y = 12; y <= 20; y += 4) {
          rect(ctx, 10, y, 12, 2, C.void, 0.55);
          rect(ctx, 10, y, 12, 1, C.stoneLit, 0.3);
        }
      } else {
        // Cracked plate with a bolt patch.
        line(ctx, 7, 24, 13, 17, C.void, 1, 0.45);
        line(ctx, 13, 17, 12, 11, C.void, 1, 0.35);
        roundRect(ctx, 19, 16, 8, 7, 2, C.slate, 0.8);
        rect(ctx, 22, 18, 2, 2, C.silver, 0.7);
      }
      noise(ctx, 2, 2, 28, 28, C.void, 0.03, rng.float.bind(rng), 0.5);
    });
  }

  for (let i = 0; i < 3; i++) {
    makeTexture(scene, `tile_wall_${i}`, 32, 32, (ctx) => {
      rect(ctx, 0, 0, 32, 32, 0x171c25);
      // Top face catches the light.
      vGradient(ctx, 0, 0, 32, 11, 0, 0x66758d, 0x3f4a5c);
      rect(ctx, 0, 0, 32, 2, C.silver, 0.55);
      rect(ctx, 0, 10, 32, 2, C.void, 0.55);
      // Front face: beveled panels.
      rect(ctx, 0, 12, 32, 20, 0x252c37);
      for (let y = 13; y < 31; y += 6) {
        roundRect(ctx, 1, y, 30, 5, 1.5, 0x2f3743);
        rect(ctx, 2, y + 1, 28, 1, C.stone, 0.55);
        rect(ctx, 2, y + 4, 28, 1, C.void, 0.35);
        const off = ((y - 13) / 6) % 2 === 0 ? 0 : 7;
        rect(ctx, 10 + off, y, 1, 5, C.void, 0.35);
        rect(ctx, 21 + off, y, 1, 5, C.void, 0.35);
      }
      if (i === 1) {
        // Pipe run.
        rect(ctx, 0, 15, 32, 4, 0x3f4a5c);
        rect(ctx, 0, 15, 32, 1, C.steel, 0.7);
        for (let x = 3; x < 32; x += 9) roundRect(ctx, x, 14, 3, 6, 1, C.slate);
      } else if (i === 2) {
        // Vent and warning strip.
        for (let x = 4; x < 28; x += 4) rect(ctx, x, 15, 2, 8, C.void, 0.55);
        rect(ctx, 0, 25, 32, 3, C.gold, 0.35);
        rect(ctx, 3, 26, 4, 1, C.ink, 0.7);
        rect(ctx, 12, 26, 4, 1, C.ink, 0.7);
        rect(ctx, 21, 26, 4, 1, C.ink, 0.7);
      } else {
        line(ctx, 6, 14, 9, 22, C.void, 1, 0.4);
      }
      noise(ctx, 0, 12, 32, 19, C.stone, 0.04, rng.float.bind(rng), 0.5);
      rect(ctx, 0, 30, 32, 2, C.void, 0.55);
    });
  }

  for (let f = 0; f < 2; f++) {
    makeTexture(scene, `tile_lava_${f}`, 32, 32, (ctx) => {
      rect(ctx, 0, 0, 32, 32, 0x3d130e);
      const g = ctx.createLinearGradient(0, 0, 0, 32);
      g.addColorStop(0, '#b3240f');
      g.addColorStop(0.5, '#ff5a1f');
      g.addColorStop(1, '#8c1c0f');
      ctx.fillStyle = g;
      ctx.fillRect(3, 3, 26, 26);
      // Bright molten veins.
      for (let i = 0; i < 5; i++) {
        const x = rng.int(4, 24);
        const y = rng.int(4, 24);
        const w = rng.int(4, 10);
        ellipse(ctx, x + (f ? 1 : 0), y, w / 2, 1.5, C.ember, 0.75);
        rect(ctx, x + (f ? 1 : 0), y, Math.min(w, 5), 1, C.gold, 0.8);
      }
      ellipse(ctx, 12 + f * 2, 14, 5, 3, C.lava, 0.6);
      ellipse(ctx, 22 - f, 22, 4, 2, C.gold, 0.5);
      // Crust rim.
      rect(ctx, 0, 0, 32, 3, 0x2a1712, 0.85);
      rect(ctx, 0, 29, 32, 3, 0x2a1712, 0.6);
      rect(ctx, 0, 0, 3, 32, 0x2a1712, 0.5);
      rect(ctx, 29, 0, 3, 32, 0x2a1712, 0.5);
    });
  }

  makeTexture(scene, 'tile_chasm', 32, 32, (ctx) => {
    rect(ctx, 0, 0, 32, 32, 0x04060a);
    const g = ctx.createRadialGradient(16, 16, 2, 16, 16, 22);
    g.addColorStop(0, 'rgba(0,0,0,0.9)');
    g.addColorStop(1, 'rgba(24,30,40,0.25)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
    rect(ctx, 0, 0, 32, 2, 0x2f3743, 0.8);
    rect(ctx, 0, 2, 32, 1, 0x1a2029, 0.8);
    line(ctx, 4, 28, 12, 20, C.steel, 1, 0.18);
    line(ctx, 20, 26, 28, 18, C.steel, 1, 0.12);
  });

  for (let f = 0; f < 2; f++) {
    makeTexture(scene, `tile_bush_${f}`, 32, 32, (ctx) => {
      ellipse(ctx, 16, 24, 13, 6, C.void, 0.35);
      ellipse(ctx, 9, 20, 8, 9, darken(C.moss, 0.25));
      ellipse(ctx, 23, 20, 8, 9, darken(C.moss, 0.25));
      ellipse(ctx, 16, 17 + (f ? 1 : 0), 11, 11, C.moss);
      ellipse(ctx, 16, 15 + (f ? 1 : 0), 9, 8, C.leaf);
      ellipse(ctx, 12, 14, 4, 3, lighten(C.leaf, 0.25), 0.7);
      ellipse(ctx, 20, 19, 3, 2, lighten(C.leaf, 0.2), 0.5);
      // Leaf notches for a hand-drawn silhouette.
      ellipse(ctx, 7, 24, 3, 2, C.void, 0.35);
      ellipse(ctx, 25, 23, 3, 2, C.void, 0.35);
      noise(ctx, 6, 10, 22, 16, C.moss, 0.08, rng.float.bind(rng));
    });
  }

  for (let f = 0; f < 2; f++) {
    makeTexture(scene, `tile_spike_${f}`, 32, 32, (ctx) => {
      rect(ctx, 1, 1, 30, 30, darken(C.steel, 0.55));
      vGradient(ctx, 2, 2, 28, 28, 3, C.slate, darken(C.slate, 0.4));
      rect(ctx, 2, 2, 28, 1, C.stoneLit, 0.7);
      for (let i = 0; i < 4; i++) {
        const x = 4 + i * 7;
        if (f === 0) {
          polygon(ctx, [[x, 27], [x + 3, 7], [x + 6, 27]], C.silver);
          polygon(ctx, [[x + 1, 26], [x + 3, 11], [x + 4, 26]], C.bone);
          rect(ctx, x + 2, 14, 1, 9, C.white, 0.8);
        } else {
          roundRect(ctx, x, 18, 6, 4, 1, C.void);
          roundRect(ctx, x + 1, 19, 4, 2, 1, C.stone);
          rect(ctx, x + 1, 19, 4, 1, C.silver, 0.5);
        }
      }
      rect(ctx, 1, 29, 30, 2, C.void, 0.5);
    });
  }

  makeTexture(scene, 'tile_pad', 32, 32, (ctx) => {
    rect(ctx, 1, 1, 30, 30, C.void, 0.35);
    ellipse(ctx, 16, 16, 14, 14, darken(C.ice, 0.55));
    ellipse(ctx, 16, 16, 12, 12, C.slate);
    ellipse(ctx, 16, 16, 10, 10, darken(C.blue, 0.55));
    ellipse(ctx, 16, 16, 8, 8, C.ink);
    polygon(ctx, [[16, 6], [23, 15], [19, 15], [19, 25], [13, 25], [13, 15], [9, 15]], C.ice);
    polygon(ctx, [[16, 8], [20, 14], [17, 14], [17, 23], [15, 23], [15, 14], [12, 14]], C.white, 0.8);
    ellipse(ctx, 16, 16, 2, 2, C.white);
  });

  for (let f = 0; f < 2; f++) {
    makeTexture(scene, `tile_teleport_${f}`, 32, 32, (ctx) => {
      rect(ctx, 1, 1, 30, 30, C.ink);
      ellipse(ctx, 16, 16, 14, 14, C.arcane, 0.16);
      ellipse(ctx, 16, 16, 12 + (f ? 1 : 0), 12 + (f ? 1 : 0), C.arcane, 0.4);
      ellipse(ctx, 16, 16, 9, 9, darken(C.arcane, 0.55));
      ellipse(ctx, 16, 16, 6, 6, C.ink);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + (f ? 0.2 : 0);
        const r = 10.5;
        ellipse(ctx, 16 + Math.cos(a) * r, 16 + Math.sin(a) * r, 1.5, 1.5, C.ice);
      }
      ellipse(ctx, 16, 16, 3.5, 3.5, C.ice, 0.9);
      ellipse(ctx, 15, 15, 1.5, 1.5, C.white);
    });
  }

  makeTexture(scene, 'tile_door', 32, 32, (ctx) => {
    vGradient(ctx, 0, 0, 32, 32, 0, 0x59657a, 0x2a313d);
    rect(ctx, 2, 2, 28, 28, 0x3f4a5c);
    rect(ctx, 2, 2, 28, 1, C.silver, 0.7);
    for (let i = 0; i < 4; i++) {
      roundRect(ctx, 5 + i * 6, 5, 4, 22, 1, C.slate);
      rect(ctx, 5 + i * 6, 5, 1, 22, C.steel, 0.5);
    }
    rect(ctx, 3, 15, 26, 3, C.gold, 0.85);
    rect(ctx, 3, 15, 26, 1, C.sand, 0.8);
    for (const [x, y] of [[3, 3], [27, 3], [3, 27], [27, 27]] as [number, number][]) {
      ellipse(ctx, x, y, 1.5, 1.5, C.silver, 0.8);
    }
    rect(ctx, 0, 30, 32, 2, C.void, 0.55);
  });
}
