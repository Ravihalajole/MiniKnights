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

  // Floors stay cool, dark and quiet so the lit walls read instantly.
  for (let i = 0; i < 3; i++) {
    makeTexture(scene, `tile_floor_${i}`, 32, 32, (ctx) => {
      rect(ctx, 0, 0, 32, 32, 0x0a0f17);
      vGradient(ctx, 1, 1, 30, 30, 3, 0x1a2230, 0x141b26);
      // Faint bevel only: the floor must not compete with walls.
      rect(ctx, 2, 1, 28, 1, 0x27354b, 0.5);
      rect(ctx, 1, 2, 1, 27, 0x232f42, 0.4);
      rect(ctx, 2, 30, 28, 1, 0x070b11, 0.75);
      rect(ctx, 30, 2, 1, 27, 0x070b11, 0.65);
      // Recessed tread studs.
      for (const [x, y] of [[6, 6], [24, 6], [6, 24], [24, 24]] as [number, number][]) {
        rect(ctx, x, y, 2, 2, 0x2b3a50, 0.65);
        rect(ctx, x, y, 1, 1, 0x3a4b65, 0.55);
      }
      if (i === 0) {
        // Drain seam.
        rect(ctx, 15, 7, 2, 18, 0x080c12, 0.7);
        rect(ctx, 16, 8, 1, 16, 0x26334a, 0.45);
      } else if (i === 1) {
        // Recessed vent.
        roundRect(ctx, 10, 12, 12, 9, 2, 0x0b1018, 0.8);
        for (let y = 14; y <= 19; y += 3) rect(ctx, 11, y, 10, 1, 0x2a374d, 0.65);
      } else {
        // Hairline crack with a bolted patch.
        line(ctx, 8, 25, 14, 18, 0x070b11, 1, 0.55);
        line(ctx, 14, 18, 13, 12, 0x070b11, 1, 0.4);
        roundRect(ctx, 19, 17, 8, 7, 2, 0x1d2839, 0.9);
        rect(ctx, 21, 19, 2, 2, 0x31405a, 0.7);
      }
      noise(ctx, 2, 2, 28, 28, 0x05080d, 0.05, rng.float.bind(rng), 0.5);
    });
  }

  // Walls are warm, bright concrete with a strong lip and a black base.
  for (let i = 0; i < 3; i++) {
    makeTexture(scene, `tile_wall_${i}`, 32, 32, (ctx) => {
      rect(ctx, 0, 0, 32, 32, 0x0a0e14);
      // Lit top face.
      vGradient(ctx, 0, 0, 32, 12, 0, 0xaab3c2, 0x6d788a);
      rect(ctx, 0, 0, 32, 2, 0xdde4ee, 0.85);
      rect(ctx, 0, 2, 32, 1, 0x8d97a9, 0.8);
      rect(ctx, 0, 10, 32, 2, 0x1a202b, 0.9);
      // Front face with stone courses.
      vGradient(ctx, 0, 13, 32, 19, 1, 0x525d6f, 0x3a4454);
      for (let y = 14; y < 29; y += 5) {
        rect(ctx, 0, y, 32, 1, 0x232b37, 0.7);
        rect(ctx, 0, y + 1, 32, 1, 0x6c788c, 0.3);
      }
      rect(ctx, 10, 13, 1, 18, 0x232b37, 0.55);
      rect(ctx, 22, 13, 1, 18, 0x232b37, 0.55);
      for (const [x, y] of [[4, 17], [27, 17], [4, 27], [27, 27]] as [number, number][]) {
        ellipse(ctx, x, y, 1.3, 1.3, 0x1d242f);
        ellipse(ctx, x - 0.3, y - 0.3, 0.7, 0.7, 0xaeb8c8, 0.8);
      }
      if (i === 1) {
        // Pipe run with clamps.
        rect(ctx, 0, 20, 32, 4, 0x69758a);
        rect(ctx, 0, 20, 32, 1, 0x9fa9ba, 0.8);
        for (let x = 3; x < 32; x += 9) roundRect(ctx, x, 19, 3, 6, 1, 0x333c4b);
      } else if (i === 2) {
        // Vent slats and a warning stripe.
        for (let x = 4; x < 28; x += 4) rect(ctx, x, 15, 2, 6, 0x1b222d, 0.7);
        rect(ctx, 0, 25, 32, 3, C.gold, 0.45);
        for (let x = 3; x < 29; x += 9) rect(ctx, x, 26, 4, 1, C.ink, 0.75);
      } else {
        line(ctx, 7, 14, 10, 21, 0x252d3a, 1, 0.5);
        line(ctx, 10, 21, 9, 28, 0x252d3a, 1, 0.4);
      }
      noise(ctx, 0, 13, 32, 16, 0x1c2430, 0.06, rng.float.bind(rng), 0.5);
      // Contact base: the darkest band on the map.
      rect(ctx, 0, 28, 32, 1, 0x0a0f17, 0.85);
      rect(ctx, 0, 29, 32, 3, 0x05070b, 0.95);
    });
  }

  makeTexture(scene, 'tile_wall_shade', 32, 14, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 14);
    g.addColorStop(0, 'rgba(0,0,0,0.58)');
    g.addColorStop(0.5, 'rgba(0,0,0,0.24)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 14);
  });

  makeTexture(scene, 'tile_wall_shade_side', 12, 32, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 12, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.42)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 12, 32);
  });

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
