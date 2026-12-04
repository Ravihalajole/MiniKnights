import Phaser from 'phaser';
import { Rng } from '@shared';
import { C, darken, lighten } from './palette';
import { ellipse, line, makeTexture, noise, rect, polygon, roundRect, softShadow, vGradient } from './pixel';

export function generatePropTextures(scene: Phaser.Scene): void {
  const rng = new Rng('foundry-props');

  for (let d = 0; d < 3; d++) {
    makeTexture(scene, `crate_${d}`, 32, 32, (ctx) => {
      softShadow(ctx, 16, 29, 14, 4, 0.45);
      roundRect(ctx, 2, 2, 28, 28, 4, darken(C.wood, 0.42));
      vGradient(ctx, 3, 3, 26, 26, 3.5, lighten(C.wood, 0.16), darken(C.wood, 0.16));
      // Planks.
      for (let y = 5; y < 27; y += 6) {
        rect(ctx, 4, y, 24, 1, darken(C.wood, 0.4), 0.8);
        rect(ctx, 4, y + 1, 24, 1, lighten(C.wood, 0.22), 0.35);
      }
      // Metal corner brackets.
      const brace = darken(C.silver, 0.28);
      for (const [x, y] of [[4, 4], [22, 4], [4, 22], [22, 22]] as [number, number][]) {
        roundRect(ctx, x, y, 6, 6, 1.5, brace);
        rect(ctx, x + 1, y + 1, 4, 1, C.silver, 0.65);
        ellipse(ctx, x + 3, y + 3, 1, 1, C.gold);
      }
      roundRect(ctx, 10, 12, 12, 8, 1.5, darken(C.wood, 0.28), 0.9);
      rect(ctx, 11, 13, 10, 1, C.woodLit, 0.6);
      if (d >= 1) {
        line(ctx, 8, 8, 12, 18, C.void, 1, 0.55);
        line(ctx, 12, 18, 10, 25, C.void, 1, 0.45);
      }
      if (d >= 2) {
        polygon(ctx, [[19, 23], [25, 21], [27, 27], [22, 28]], darken(C.wood, 0.5));
        noise(ctx, 18, 19, 9, 9, C.void, 0.12, rng.float.bind(rng), 0.5);
      }
    });
  }

  for (let d = 0; d < 2; d++) {
    makeTexture(scene, `barrel_${d}`, 32, 32, (ctx) => {
      softShadow(ctx, 16, 29, 12, 4, 0.45);
      roundRect(ctx, 4, 4, 24, 26, 6, darken(C.rust, 0.4));
      vGradient(ctx, 5, 4, 22, 26, 5, C.rust, darken(C.rust, 0.3));
      // Top rim.
      ellipse(ctx, 16, 6, 10, 4, darken(C.rust, 0.3));
      ellipse(ctx, 16, 6, 8, 3, 0x6e2a16);
      ellipse(ctx, 16, 6, 5, 2, C.ember, 0.55);
      // Bands.
      for (const y of [10, 23]) {
        roundRect(ctx, 4, y, 24, 4, 1, C.slate);
        rect(ctx, 5, y + 1, 22, 1, C.steel, 0.65);
      }
      // Hazard stripe.
      for (let i = 0; i < 4; i++) {
        polygon(ctx, [[8 + i * 6, 20], [11 + i * 6, 14], [13 + i * 6, 20]], C.gold, 0.9);
      }
      rect(ctx, 6, 5, 3, 23, C.ember, 0.28);
      rect(ctx, 7, 8, 1, 13, C.white, 0.3);
      if (d === 1) {
        line(ctx, 9, 7, 13, 19, C.void, 1, 0.5);
        ellipse(ctx, 24, 14, 3, 2, darken(C.rust, 0.5), 0.7);
      }
      ellipse(ctx, 16, 31, 11, 2, C.void, 0.3);
    });
  }

  for (let d = 0; d < 3; d++) {
    makeTexture(scene, `pillar_${d}`, 64, 64, (ctx) => {
      softShadow(ctx, 32, 58, 26, 6, 0.5);
      // Base.
      roundRect(ctx, 6, 50, 52, 10, 3, darken(C.stone, 0.35));
      roundRect(ctx, 8, 49, 48, 4, 2, C.stoneLit, 0.7);
      // Shaft.
      vGradient(ctx, 10, 12, 44, 40, 4, lighten(C.stone, 0.18), darken(C.stone, 0.3));
      rect(ctx, 12, 14, 3, 34, C.stoneLit, 0.5);
      rect(ctx, 49, 14, 3, 34, C.void, 0.35);
      // Cap.
      roundRect(ctx, 4, 8, 56, 8, 3, C.slate);
      roundRect(ctx, 6, 6, 52, 6, 3, C.stoneLit);
      rect(ctx, 8, 6, 48, 2, C.silver, 0.55);
      // Stone courses.
      for (let y = 20; y < 50; y += 7) {
        rect(ctx, 11, y, 42, 1, C.void, 0.28);
        rect(ctx, 11, y + 1, 42, 1, C.stoneLit, 0.18);
      }
      if (d >= 1) {
        line(ctx, 22, 16, 27, 29, C.void, 1.5, 0.55);
        line(ctx, 27, 29, 23, 41, C.void, 1.5, 0.45);
      }
      if (d >= 2) {
        line(ctx, 41, 15, 37, 27, C.void, 1.5, 0.55);
        polygon(ctx, [[38, 38], [47, 34], [50, 43], [42, 48]], darken(C.stone, 0.42));
        noise(ctx, 32, 30, 16, 14, C.void, 0.1, rng.float.bind(rng), 0.55);
      }
    });
  }

  makeTexture(scene, 'dummy', 32, 32, (ctx) => {
    softShadow(ctx, 16, 30, 10, 3, 0.5);
    // Post and crossbar.
    roundRect(ctx, 14, 18, 4, 12, 1.5, darken(C.wood, 0.25));
    roundRect(ctx, 6, 24, 20, 4, 2, C.wood);
    rect(ctx, 7, 24, 18, 1, C.woodLit, 0.6);
    // Body target.
    ellipse(ctx, 16, 15, 11, 10, darken(C.sand, 0.28));
    ellipse(ctx, 16, 15, 9, 8, C.sand);
    ellipse(ctx, 16, 15, 6, 5, C.bone, 0.55);
    ellipse(ctx, 16, 15, 3.5, 3, C.blood);
    ellipse(ctx, 16, 15, 1.5, 1.5, C.white, 0.8);
    ellipse(ctx, 13, 12, 2, 2, C.white, 0.25);
    // Head.
    ellipse(ctx, 16, 4, 4.5, 4, C.sand);
    rect(ctx, 15, 3, 2, 2, C.blood, 0.8);
    line(ctx, 16, 7, 16, 9, C.void, 1, 0.4);
  });

  for (let f = 0; f < 2; f++) {
    makeTexture(scene, `torch_${f}`, 32, 32, (ctx) => {
      // Warm halo.
      const g = ctx.createRadialGradient(16, 11, 1, 16, 11, 12);
      g.addColorStop(0, 'rgba(255,201,74,0.5)');
      g.addColorStop(1, 'rgba(255,122,47,0)');
      ctx.fillStyle = g;
      ctx.fillRect(2, 0, 28, 24);
      roundRect(ctx, 14, 16, 4, 14, 1.5, darken(C.wood, 0.2));
      rect(ctx, 15, 18, 1, 10, C.woodLit, 0.5);
      roundRect(ctx, 12, 15, 8, 3, 1, C.steel);
      roundRect(ctx, 12, 20, 8, 2, 1, C.slate);
      // Flame.
      const fy = f ? 1 : 0;
      ellipse(ctx, 16, 10 + fy, 5, 7, C.ember);
      ellipse(ctx, 16, 9 + fy, 3.5, 5.5, C.gold);
      ellipse(ctx, 16, 10 + fy, 1.8, 3.5, C.white, 0.9);
      ellipse(ctx, 15, 7 + fy, 1, 2, C.white);
    });
  }

  makeTexture(scene, 'pickup_health', 16, 16, (ctx) => {
    ellipse(ctx, 8, 8, 7.5, 7.5, C.blood, 0.25);
    roundRect(ctx, 2, 2, 12, 12, 3.5, C.ink, 0.95);
    roundRect(ctx, 3, 3, 10, 10, 3, C.bone);
    roundRect(ctx, 6, 4, 4, 8, 1.5, C.blood);
    roundRect(ctx, 4, 6, 8, 4, 1.5, C.blood);
    rect(ctx, 6, 5, 2, 2, C.white, 0.65);
  });

  makeTexture(scene, 'pickup_ammo', 16, 16, (ctx) => {
    ellipse(ctx, 8, 8, 7.5, 7.5, C.blue, 0.2);
    roundRect(ctx, 2, 2, 12, 12, 3.5, C.ink, 0.95);
    roundRect(ctx, 3, 3, 10, 10, 3, C.steel);
    rect(ctx, 3, 3, 10, 1, C.bone, 0.55);
    for (let i = 0; i < 3; i++) {
      roundRect(ctx, 5 + i * 2.5, 5, 1.8, 6, 0.8, C.gold);
      rect(ctx, 5 + i * 2.5, 5, 1, 2, C.white, 0.7);
    }
  });

  makeTexture(scene, 'pickup_gold', 16, 16, (ctx) => {
    ellipse(ctx, 8, 8, 7.5, 7.5, C.gold, 0.22);
    ellipse(ctx, 8, 8, 6, 6, darken(C.gold, 0.2));
    ellipse(ctx, 8, 8, 4.5, 4.5, C.gold);
    ellipse(ctx, 6.5, 6.5, 1.5, 1.5, C.white, 0.7);
    rect(ctx, 5, 8, 6, 1.5, darken(C.gold, 0.35), 0.6);
  });

  makeTexture(scene, 'chest', 32, 24, (ctx) => {
    softShadow(ctx, 16, 22, 14, 3, 0.45);
    roundRect(ctx, 2, 6, 28, 16, 3, darken(C.wood, 0.45));
    vGradient(ctx, 3, 7, 26, 14, 2.5, C.wood, darken(C.wood, 0.22));
    // Lid.
    roundRect(ctx, 2, 5, 28, 7, 3, darken(C.wood, 0.2));
    vGradient(ctx, 3, 5, 26, 6, 2.5, C.woodLit, C.wood);
    // Gold bands.
    rect(ctx, 2, 11, 28, 2, C.gold, 0.9);
    rect(ctx, 2, 11, 28, 1, C.sand, 0.8);
    for (const x of [7, 23]) {
      rect(ctx, x, 5, 2, 16, C.gold, 0.9);
      rect(ctx, x, 5, 1, 16, C.sand, 0.6);
    }
    roundRect(ctx, 14, 9, 4, 6, 1.5, C.gold);
    rect(ctx, 15, 11, 2, 2, C.void);
    rect(ctx, 4, 18, 24, 1, darken(C.wood, 0.45), 0.8);
    rect(ctx, 4, 6, 24, 1, C.white, 0.18);
  });

  // Park ducks: two frames of a small cream bird with an orange bill.
  const duckOutline = 0x2f4a33;
  const duckCream = 0xfff6e8;
  const duckWing = 0xe8d9b0;
  for (let f = 0; f < 2; f++) {
    makeTexture(scene, `duck_${f}`, 32, 32, (ctx) => {
      const bob = f * 0.7;
      softShadow(ctx, 15, 27, 10, 3.2, 0.32);
      // Tail.
      polygon(ctx, [[9, 18], [4, 14 + bob], [7, 21 + bob]], duckOutline);
      polygon(ctx, [[9, 18], [6, 16 + bob], [8, 20 + bob]], duckCream);
      // Body.
      ellipse(ctx, 15, 20 + bob, 9.5, 6.8, duckOutline);
      ellipse(ctx, 15, 19.5 + bob, 8.6, 5.9, duckCream);
      ellipse(ctx, f === 0 ? 12 : 12.5, 19 + bob, 4.2, 3, duckWing);
      ellipse(ctx, f === 0 ? 10.5 : 11, 18 + bob, 2, 1.2, C.white, 0.55);
      // Head and neck.
      ellipse(ctx, 22, 13 - bob, 5.2, 5.2, duckOutline);
      ellipse(ctx, 22, 12.6 - bob, 4.3, 4.3, duckCream);
      // Bill.
      polygon(ctx, [[25.4, 11.6 - bob], [30, 13.4 - bob], [25.4, 15.2 - bob]], 0xf6d365);
      line(ctx, 26, 12.4 - bob, 28.6, 13.4 - bob, duckOutline, 0.8);
      // Eye.
      ellipse(ctx, 23.2, 11.3 - bob, 1.05, 1.2, duckOutline);
      ellipse(ctx, 23.5, 11, 0.35, 0.4, C.white, 0.85);
    });
  }
}
