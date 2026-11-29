import Phaser from 'phaser';
import { C } from './palette';
import { ellipse, line, makeTexture, polygon, rect } from './pixel';

/** Seven enemy silhouettes, the boss and the shrine, all drawn from code. */
export function generateEnemyTextures(scene: Phaser.Scene): void {
  makeTexture(scene, 'enemy_slime', 32, 28, (ctx) => {
    ellipse(ctx, 16, 21, 13, 7, C.void, 0.4);
    ellipse(ctx, 16, 16, 12, 11, 0x2e6b4f);
    ellipse(ctx, 16, 13, 9, 8, 0x46a86b);
    ellipse(ctx, 13, 11, 2.5, 3, C.white, 0.85);
    ellipse(ctx, 19, 11, 2.5, 3, C.white, 0.85);
    rect(ctx, 12, 10, 2, 2, C.void);
    rect(ctx, 18, 10, 2, 2, C.void);
    rect(ctx, 13, 18, 6, 2, C.void, 0.5);
  });

  makeTexture(scene, 'enemy_turret', 32, 32, (ctx) => {
    ellipse(ctx, 16, 27, 13, 5, C.void, 0.45);
    rect(ctx, 6, 16, 20, 10, C.slate);
    rect(ctx, 8, 18, 16, 6, C.stone);
    ellipse(ctx, 16, 15, 9, 9, C.stoneLit);
    ellipse(ctx, 16, 15, 6, 6, C.slate);
    ellipse(ctx, 16, 15, 3, 3, C.blood);
    ellipse(ctx, 15, 14, 1, 1, C.white);
    rect(ctx, 3, 21, 26, 2, C.steel);
    rect(ctx, 8, 27, 3, 4, C.steel);
    rect(ctx, 21, 27, 3, 4, C.steel);
  });

  makeTexture(scene, 'enemy_charger', 36, 30, (ctx) => {
    ellipse(ctx, 18, 25, 15, 5, C.void, 0.4);
    polygon(ctx, [[4, 20], [10, 9], [26, 8], [33, 18], [26, 24], [9, 24]], 0xffb13b);
    polygon(ctx, [[9, 18], [13, 11], [25, 10], [30, 17], [24, 20], [11, 20]], 0xffd27a);
    rect(ctx, 22, 12, 3, 3, C.void);
    rect(ctx, 27, 14, 4, 3, C.blood);
    line(ctx, 4, 21, 0, 24, C.void, 2);
    line(ctx, 33, 18, 36, 20, C.void, 2);
    rect(ctx, 8, 23, 4, 4, C.void, 0.6);
  });

  makeTexture(scene, 'enemy_archer', 30, 34, (ctx) => {
    ellipse(ctx, 15, 30, 11, 4, C.void, 0.4);
    rect(ctx, 11, 14, 8, 13, C.slate);
    ellipse(ctx, 15, 10, 7, 7, 0x7fe3ff);
    rect(ctx, 12, 9, 2, 2, C.void);
    rect(ctx, 17, 9, 2, 2, C.void);
    polygon(ctx, [[6, 12], [10, 8], [12, 20], [8, 24]], 0x2e6b4f);
    line(ctx, 21, 6, 21, 26, C.wood, 2);
    line(ctx, 21, 6, 25, 16, C.bone, 1);
    line(ctx, 21, 26, 25, 16, C.bone, 1);
  });

  makeTexture(scene, 'enemy_bomber', 32, 30, (ctx) => {
    ellipse(ctx, 16, 26, 12, 5, C.void, 0.4);
    ellipse(ctx, 16, 17, 11, 11, 0x7a2a20);
    ellipse(ctx, 16, 15, 8, 8, 0xff3d1f);
    ellipse(ctx, 16, 15, 4, 4, 0xff7a2f);
    rect(ctx, 12, 13, 2, 2, C.void);
    rect(ctx, 18, 13, 2, 2, C.void);
    line(ctx, 16, 6, 20, 2, C.steel, 2);
    ellipse(ctx, 21, 2, 2, 2, C.gold);
    rect(ctx, 7, 20, 18, 2, C.void, 0.4);
  });

  makeTexture(scene, 'enemy_shielder', 34, 34, (ctx) => {
    ellipse(ctx, 17, 31, 13, 4, C.void, 0.4);
    rect(ctx, 10, 12, 13, 16, C.slate);
    ellipse(ctx, 16, 9, 7, 7, 0x9aa8bc);
    rect(ctx, 13, 8, 2, 2, C.void);
    rect(ctx, 18, 8, 2, 2, C.void);
    polygon(ctx, [[21, 5], [31, 9], [31, 25], [21, 29], [18, 17]], C.steel);
    polygon(ctx, [[22, 8], [28, 11], [28, 23], [22, 26], [20, 17]], C.silver);
    line(ctx, 24, 11, 24, 23, C.white, 1, 0.6);
  });

  makeTexture(scene, 'enemy_summoner', 32, 36, (ctx) => {
    ellipse(ctx, 16, 32, 11, 4, C.void, 0.4);
    polygon(ctx, [[9, 30], [12, 13], [20, 13], [23, 30]], 0x4a2a6b);
    ellipse(ctx, 16, 10, 8, 8, 0xb36bff);
    ellipse(ctx, 16, 10, 5, 5, 0x2a123f);
    ellipse(ctx, 15, 9, 1.5, 1.5, C.white);
    ellipse(ctx, 18, 9, 1.5, 1.5, C.white);
    line(ctx, 6, 18, 2, 13, 0xb36bff, 2);
    line(ctx, 26, 18, 30, 13, 0xb36bff, 2);
    ellipse(ctx, 16, 26, 5, 3, 0xb36bff, 0.5);
  });

  makeTexture(scene, 'boss_warden', 96, 96, (ctx) => {
    ellipse(ctx, 48, 86, 38, 8, C.void, 0.5);
    rect(ctx, 22, 30, 52, 46, 0x394457);
    rect(ctx, 28, 36, 40, 34, 0x4e5c73);
    rect(ctx, 36, 42, 24, 22, 0x151a24);
    ellipse(ctx, 48, 52, 10, 12, 0xff7a2f);
    ellipse(ctx, 48, 52, 5, 7, 0xffd27a);
    for (let i = 0; i < 4; i++) rect(ctx, 34 + i * 7, 41, 3, 4, 0xd7dee8, 0.8);
    polygon(ctx, [[8, 36], [24, 28], [26, 48], [14, 58]], 0x394457);
    polygon(ctx, [[88, 36], [72, 28], [70, 48], [82, 58]], 0x394457);
    ellipse(ctx, 48, 22, 20, 16, 0x4e5c73);
    ellipse(ctx, 48, 22, 14, 11, 0x222a38);
    ellipse(ctx, 40, 20, 4, 4, 0xff7a2f);
    ellipse(ctx, 56, 20, 4, 4, 0xff7a2f);
    rect(ctx, 38, 20, 3, 3, C.white);
    rect(ctx, 54, 20, 3, 3, C.white);
    rect(ctx, 40, 29, 16, 3, 0x151a24);
    rect(ctx, 34, 76, 12, 14, 0x394457);
    rect(ctx, 50, 76, 12, 14, 0x394457);
  });

  makeTexture(scene, 'boss_core', 40, 40, (ctx) => {
    ellipse(ctx, 20, 20, 17, 17, 0xff3d1f, 0.25);
    ellipse(ctx, 20, 20, 10, 10, 0xff7a2f);
    ellipse(ctx, 20, 20, 5, 5, 0xffd27a);
  });

  makeTexture(scene, 'shrine', 32, 36, (ctx) => {
    ellipse(ctx, 16, 32, 12, 4, C.void, 0.4);
    rect(ctx, 8, 24, 16, 8, C.stone);
    rect(ctx, 10, 26, 12, 4, C.stoneLit);
    rect(ctx, 13, 10, 6, 16, C.steel);
    rect(ctx, 14, 11, 4, 14, C.silver);
    ellipse(ctx, 16, 8, 7, 7, 0xb36bff, 0.4);
    ellipse(ctx, 16, 8, 4, 4, 0x7fe3ff);
    rect(ctx, 15, 3, 2, 10, C.white, 0.8);
    rect(ctx, 11, 7, 10, 2, C.white, 0.8);
  });

  makeTexture(scene, 'rubble', 64, 64, (ctx) => {
    ellipse(ctx, 32, 48, 26, 10, C.void, 0.45);
    polygon(ctx, [[8, 48], [16, 30], [26, 34], [34, 24], [50, 36], [58, 50], [40, 54], [22, 55]], 0x394457);
    polygon(ctx, [[18, 42], [26, 32], [34, 38], [30, 46]], 0x4e5c73);
    rect(ctx, 38, 40, 8, 4, C.stoneLit, 0.6);
  });
}
