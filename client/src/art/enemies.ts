import Phaser from 'phaser';
import { C, css, darken, lighten } from './palette';
import { ellipse, line, makeTexture, outline, polygon, rect, roundRect, softShadow } from './pixel';

/** Seven rounded enemy silhouettes, the boss and the shrine, all drawn from code. */
export function generateEnemyTextures(scene: Phaser.Scene): void {
  makeTexture(scene, 'enemy_slime', 32, 28, (ctx) => {
    softShadow(ctx, 16, 25, 12, 3.5, 0.45);
    const g = ctx.createRadialGradient(13, 12, 1, 16, 16, 14);
    g.addColorStop(0, '#7fe08a');
    g.addColorStop(0.55, css(C.leaf));
    g.addColorStop(1, css(darken(C.moss, 0.3)));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(16, 16, 12, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ellipse(ctx, 17, 20, 9, 4, darken(C.moss, 0.25), 0.55);
    ellipse(ctx, 12, 10, 4, 3, C.white, 0.35);
    // Eyes with glossy shines.
    for (const x of [12, 20]) {
      ellipse(ctx, x, 12, 3, 3.6, C.white);
      ellipse(ctx, x + 0.5, 12.5, 1.8, 2.2, C.void);
      ellipse(ctx, x - 0.5, 11, 1, 1, C.white, 0.9);
    }
    roundRect(ctx, 13, 18, 6, 2, 1, C.void, 0.55);
    outline(ctx, 32, 28, C.void);
  });

  makeTexture(scene, 'enemy_turret', 32, 32, (ctx) => {
    softShadow(ctx, 16, 29, 12, 3.5, 0.45);
    // Splayed legs.
    roundRect(ctx, 6, 23, 4, 6, 2, darken(C.steel, 0.25));
    roundRect(ctx, 22, 23, 4, 6, 2, darken(C.steel, 0.25));
    // Base and dome.
    roundRect(ctx, 5, 16, 22, 9, 4, darken(C.slate, 0.2));
    roundRect(ctx, 7, 14, 18, 6, 3, C.stone);
    const g = ctx.createRadialGradient(13, 12, 1, 16, 15, 11);
    g.addColorStop(0, css(lighten(C.stone, 0.28)));
    g.addColorStop(1, css(C.slate));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(16, 14, 9, 0, Math.PI * 2);
    ctx.fill();
    // Eye lens.
    ellipse(ctx, 16, 14, 5.5, 5.5, C.ink);
    ellipse(ctx, 16, 14, 4, 4, C.blood);
    ellipse(ctx, 16, 14, 2, 2, C.gold);
    ellipse(ctx, 14.5, 12.5, 1.2, 1.2, C.white);
    rect(ctx, 6, 16, 1.5, 8, C.silver, 0.4);
    outline(ctx, 32, 32, C.void);
  });

  makeTexture(scene, 'enemy_charger', 36, 30, (ctx) => {
    softShadow(ctx, 18, 27, 15, 3.5, 0.45);
    // Rounded boar body.
    roundRect(ctx, 5, 10, 27, 14, 8, darken(C.orange, 0.35));
    roundRect(ctx, 6, 9, 25, 13, 7, C.orange);
    ellipse(ctx, 25, 13, 7, 6, C.orange);
    ellipse(ctx, 25, 12, 5, 4, lighten(C.orange, 0.25), 0.55);
    // Snout, tusk and eye.
    roundRect(ctx, 28, 14, 6, 5, 2.5, lighten(C.orange, 0.15));
    ellipse(ctx, 31, 15, 1, 1, C.void);
    polygon(ctx, [[29, 19], [33, 23], [28, 21]], C.bone);
    ellipse(ctx, 24, 12, 2.2, 2.2, C.void);
    ellipse(ctx, 23.5, 11.5, 0.8, 0.8, C.white);
    // Stubby legs and tail.
    roundRect(ctx, 9, 22, 5, 5, 2, darken(C.orange, 0.45));
    roundRect(ctx, 21, 22, 5, 5, 2, darken(C.orange, 0.45));
    polygon(ctx, [[5, 14], [0, 12], [5, 18]], darken(C.orange, 0.4));
    outline(ctx, 36, 30, C.void);
  });

  makeTexture(scene, 'enemy_archer', 30, 34, (ctx) => {
    softShadow(ctx, 15, 31, 10, 3, 0.45);
    // Robe.
    polygon(ctx, [[15, 9], [23, 28], [7, 28]], darken(C.slate, 0.15));
    polygon(ctx, [[15, 12], [20, 27], [10, 27]], C.slate);
    // Hood and face.
    roundRect(ctx, 9, 4, 13, 11, 6, darken(C.moss, 0.3));
    roundRect(ctx, 11, 5, 9, 9, 4.5, C.ink);
    ellipse(ctx, 13.5, 10, 1.6, 2, C.ice);
    ellipse(ctx, 17.5, 10, 1.6, 2, C.ice);
    ellipse(ctx, 13.2, 9.6, 0.6, 0.8, C.white, 0.9);
    ellipse(ctx, 17.2, 9.6, 0.6, 0.8, C.white, 0.9);
    // Bow.
    line(ctx, 24, 5, 24, 27, darken(C.wood, 0.2), 2);
    line(ctx, 24, 5, 28, 16, C.bone, 1);
    line(ctx, 24, 27, 28, 16, C.bone, 1);
    line(ctx, 24, 16, 28, 16, C.silver, 1);
    outline(ctx, 30, 34, C.void);
  });

  makeTexture(scene, 'enemy_bomber', 32, 30, (ctx) => {
    softShadow(ctx, 16, 27, 12, 3.5, 0.45);
    // Round bomb body with a hot core.
    const g = ctx.createRadialGradient(13, 13, 1, 16, 16, 12);
    g.addColorStop(0, css(lighten(C.blood, 0.2)));
    g.addColorStop(0.6, css(C.blood));
    g.addColorStop(1, css(darken(C.blood, 0.5)));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(16, 16, 11, 0, Math.PI * 2);
    ctx.fill();
    ellipse(ctx, 16, 16, 6, 6, C.ember, 0.8);
    ellipse(ctx, 16, 16, 3, 3, C.gold);
    ellipse(ctx, 12, 11, 3, 2, C.white, 0.3);
    // Eyes.
    ellipse(ctx, 12, 14, 2, 2.4, C.white);
    ellipse(ctx, 20, 14, 2, 2.4, C.white);
    ellipse(ctx, 12, 14.5, 1.2, 1.4, C.void);
    ellipse(ctx, 20, 14.5, 1.2, 1.4, C.void);
    // Fuse and spark.
    line(ctx, 16, 5, 20, 1, C.steel, 2);
    ellipse(ctx, 21, 1, 2.2, 2.2, C.gold, 0.8);
    ellipse(ctx, 21, 1, 1.2, 1.2, C.white);
    outline(ctx, 32, 30, C.void);
  });

  makeTexture(scene, 'enemy_shielder', 34, 34, (ctx) => {
    softShadow(ctx, 17, 31, 12, 3.5, 0.45);
    // Body.
    roundRect(ctx, 10, 10, 14, 18, 6, darken(C.steel, 0.35));
    roundRect(ctx, 11, 11, 12, 16, 5, C.slate);
    // Helmet and eyes.
    roundRect(ctx, 9, 4, 14, 10, 6, C.steel);
    roundRect(ctx, 11, 6, 10, 6, 3, C.ink);
    ellipse(ctx, 13.5, 9, 1.5, 1.8, C.ice);
    ellipse(ctx, 18.5, 9, 1.5, 1.8, C.ice);
    rect(ctx, 12, 5, 8, 1, C.silver, 0.6);
    // Shield.
    polygon(ctx, [[22, 5], [32, 9], [32, 25], [22, 29], [18, 17]], darken(C.steel, 0.3));
    polygon(ctx, [[23, 8], [29, 11], [29, 23], [23, 26], [20, 17]], C.silver);
    polygon(ctx, [[24, 13], [27, 17], [24, 21], [21, 17]], C.gold, 0.85);
    line(ctx, 25, 10, 25, 24, C.white, 1, 0.5);
    outline(ctx, 34, 34, C.void);
  });

  makeTexture(scene, 'enemy_summoner', 32, 36, (ctx) => {
    softShadow(ctx, 16, 33, 10, 3, 0.45);
    // Robe.
    polygon(ctx, [[11, 32], [13, 12], [19, 12], [21, 32]], darken(0x4a2a6b, 0.3));
    polygon(ctx, [[12, 30], [14, 14], [18, 14], [20, 30]], 0x4a2a6b);
    // Hood and void face.
    roundRect(ctx, 8, 5, 16, 12, 6, darken(C.arcane, 0.55));
    roundRect(ctx, 10, 7, 12, 9, 5, 0x2a123f);
    ellipse(ctx, 13, 11, 1.5, 1.8, C.ice);
    ellipse(ctx, 19, 11, 1.5, 1.8, C.ice);
    // Floating orb.
    ellipse(ctx, 16, 22, 4, 3, C.arcane, 0.35);
    ellipse(ctx, 16, 21, 2.5, 2.5, C.arcane);
    ellipse(ctx, 15.5, 20.5, 1, 1, C.white);
    // Sleeves.
    line(ctx, 9, 17, 4, 13, C.arcane, 2, 0.8);
    line(ctx, 23, 17, 28, 13, C.arcane, 2, 0.8);
    outline(ctx, 32, 36, C.void);
  });

  makeTexture(scene, 'boss_warden', 96, 96, (ctx) => {
    softShadow(ctx, 48, 88, 36, 7, 0.55);
    // Shoulders and arms.
    polygon(ctx, [[10, 38], [28, 30], [30, 54], [16, 62]], darken(C.stone, 0.3));
    polygon(ctx, [[86, 38], [68, 30], [66, 54], [80, 62]], darken(C.stone, 0.3));
    rect(ctx, 12, 40, 14, 5, C.steel);
    rect(ctx, 70, 40, 14, 5, C.steel);
    // Torso.
    roundRect(ctx, 24, 30, 48, 46, 8, darken(C.stone, 0.15));
    roundRect(ctx, 28, 34, 40, 38, 6, C.stoneLit);
    roundRect(ctx, 34, 42, 28, 24, 5, C.ink);
    // Glowing core.
    ellipse(ctx, 48, 54, 14, 14, C.ember, 0.25);
    ellipse(ctx, 48, 54, 9, 10, C.ember);
    ellipse(ctx, 48, 54, 5, 6, C.gold);
    ellipse(ctx, 48, 54, 2, 3, C.white);
    // Vents.
    for (let i = 0; i < 4; i++) {
      rect(ctx, 31 + i * 9, 36, 4, 4, darken(C.steel, 0.2));
      rect(ctx, 31 + i * 9, 36, 4, 1, C.silver, 0.6);
    }
    // Head.
    roundRect(ctx, 36, 12, 24, 20, 9, C.steel);
    roundRect(ctx, 39, 15, 18, 14, 7, C.slate);
    ellipse(ctx, 43, 21, 4, 4, C.blood);
    ellipse(ctx, 53, 21, 4, 4, C.blood);
    ellipse(ctx, 43, 21, 2, 2, C.gold);
    ellipse(ctx, 53, 21, 2, 2, C.gold);
    ellipse(ctx, 42, 20, 1, 1, C.white);
    ellipse(ctx, 52, 20, 1, 1, C.white);
    roundRect(ctx, 42, 27, 12, 3, 1.5, C.void, 0.7);
    // Feet.
    roundRect(ctx, 31, 74, 13, 14, 4, C.stone);
    roundRect(ctx, 52, 74, 13, 14, 4, C.stone);
    rect(ctx, 31, 74, 13, 2, C.stoneLit, 0.7);
    rect(ctx, 52, 74, 13, 2, C.stoneLit, 0.7);
    outline(ctx, 96, 96, C.void);
  });

  makeTexture(scene, 'boss_core', 40, 40, (ctx) => {
    const g = ctx.createRadialGradient(20, 20, 1, 20, 20, 20);
    g.addColorStop(0, 'rgba(255,247,255,0.95)');
    g.addColorStop(0.35, 'rgba(255,201,74,0.85)');
    g.addColorStop(0.7, 'rgba(255,61,31,0.45)');
    g.addColorStop(1, 'rgba(255,61,31,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 40, 40);
    ellipse(ctx, 20, 20, 10, 10, C.ember, 0.9);
    ellipse(ctx, 20, 20, 6, 6, C.gold);
    ellipse(ctx, 20, 20, 2.5, 2.5, C.white);
  });

  makeTexture(scene, 'shrine', 32, 36, (ctx) => {
    softShadow(ctx, 16, 33, 11, 3, 0.45);
    // Pedestal.
    roundRect(ctx, 7, 24, 18, 8, 3, darken(C.stone, 0.3));
    roundRect(ctx, 9, 25, 14, 4, 2, C.stoneLit);
    // Column.
    roundRect(ctx, 13, 12, 6, 14, 2, C.steel);
    rect(ctx, 14, 13, 2, 12, C.silver, 0.7);
    // Crystal.
    polygon(ctx, [[16, 1], [22, 9], [16, 15], [10, 9]], C.ice, 0.16);
    polygon(ctx, [[16, 3], [20, 9], [16, 13], [12, 9]], C.ice, 0.85);
    polygon(ctx, [[16, 4], [18, 9], [16, 11], [14, 9]], C.white, 0.8);
    ellipse(ctx, 16, 9, 9, 7, C.arcane, 0.12);
    outline(ctx, 32, 36, C.void);
  });

  makeTexture(scene, 'rubble', 64, 64, (ctx) => {
    softShadow(ctx, 32, 52, 26, 6, 0.5);
    polygon(ctx, [[8, 48], [14, 30], [26, 34], [34, 22], [50, 34], [58, 50], [40, 55], [22, 55]], darken(C.stone, 0.35));
    polygon(ctx, [[16, 44], [24, 31], [34, 37], [30, 47]], C.stone);
    polygon(ctx, [[30, 28], [38, 24], [44, 34], [36, 40]], C.stoneLit);
    rect(ctx, 18, 35, 9, 2, C.stoneLit, 0.6);
    rect(ctx, 37, 41, 8, 2, C.stoneLit, 0.5);
    ellipse(ctx, 47, 46, 5, 3, C.void, 0.3);
    outline(ctx, 64, 64, C.void);
  });
}
