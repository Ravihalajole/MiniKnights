// base/backDetailsBatch4.ts — Batch 4 (Backpacks 31–33)

import {
  type DetailedBackDef,
  registerBackRenderer,
  withBackTransform,
} from './backDetails';
import {
  OUTLINE_W,
  drawCelCapsule,
  drawCelEllipse,
  drawCelRoundedRect,
} from './shapes';

// ============================================================================
// BATCH 4 CATALOG (BACKPACKS 31–33)
// ============================================================================

export const BACKS_BATCH_4: readonly DetailedBackDef[] = [
  {
    id: 131,
    name: 'Giant Boba Tea Cup',
    rarity: 'rare',
    unlockLevel: 5,
    patternId: 'giant_boba_cup',
    primary: { base: '#e8c499', shadow: '#c29b6d', light: '#fae0be' },
    accent: { base: '#2b221e', shadow: '#140f0d', light: '#4d3e38' },
    secondary: { base: '#ff9ec2', shadow: '#d67499', light: '#ffd4e4' },
  },
  {
    id: 132,
    name: 'Floating Retro CRT TV',
    rarity: 'epic',
    unlockLevel: 13,
    patternId: 'retro_crt_tv',
    primary: { base: '#c4ccd6', shadow: '#8c96a6', light: '#edf2f7' },
    accent: { base: '#49e6a6', shadow: '#22b579', light: '#a8ffd9' },
    secondary: { base: '#3d424d', shadow: '#22252b', light: '#5c6373' },
  },
  {
    id: 133,
    name: 'Strapped Skateboard',
    rarity: 'common',
    unlockLevel: 3,
    patternId: 'strapped_skateboard',
    primary: { base: '#e85848', shadow: '#bd3526', light: '#ff877a' },
    accent: { base: '#f5d77f', shadow: '#cca949', light: '#fff0bd' },
    secondary: { base: '#2b2d36', shadow: '#14151c', light: '#4d5161' },
  },
];

// ============================================================================
// BATCH 4 RENDERERS (BACKPACKS 31–33)
// ============================================================================

// 31. Giant boba tea cup
registerBackRenderer('giant_boba_cup', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  const straw = back.secondary ?? { base: '#ff9ec2', shadow: '#d67499', light: '#ffd4e4' };
  const pearl = back.accent.base;

  withBackTransform(ctx, skeleton, () => {
    const cx = dir === 'side' ? -1.4 : 0;
    const topW = dir === 'side' ? 6.2 : dir === 'up' ? 10.6 : 14.4;
    const botW = topW * 0.72;
    const h = 10.6;
    const topY = -4.2;
    const botY = topY + h;

    // Thick angled boba straw sticking out of the cup lid
    ctx.save();
    ctx.translate(cx + (dir === 'side' ? 0.6 : 2.6), topY);
    ctx.rotate(0.24);
    drawCelRoundedRect(ctx, -1.2, -5.6, 2.4, 6.4, 0.9, straw, o, 0.85);
    ctx.restore();

    // Tapered milk-tea cup body
    ctx.beginPath();
    ctx.moveTo(cx - topW * 0.5, topY);
    ctx.lineTo(cx + topW * 0.5, topY);
    ctx.lineTo(cx + botW * 0.5, botY);
    ctx.quadraticCurveTo(cx, botY + 1.4, cx - botW * 0.5, botY);
    ctx.closePath();
    ctx.fillStyle = back.primary.base;
    ctx.fill();

    // Tapioca boba pearls settled at the bottom of the cup
    ctx.save();
    ctx.clip();
    ctx.fillStyle = pearl;
    const pearlCols = dir === 'side' ? 3 : 5;
    for (let i = 0; i < pearlCols; i += 1) {
      const px = cx - botW * 0.36 + (i / Math.max(1, pearlCols - 1)) * (botW * 0.72);
      ctx.beginPath();
      ctx.arc(px, botY - 1.3, 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = o;
    ctx.lineWidth = OUTLINE_W;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Dome lid rim
    drawCelRoundedRect(ctx, cx - topW * 0.54, topY - 1.4, topW * 1.08, 2.2, 1.0, back.primary, o, 0.85);
  });
});

// 32. Floating retro CRT television
registerBackRenderer('retro_crt_tv', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  const screen = back.accent;
  const dial = back.secondary ?? { base: '#3d424d', shadow: '#22252b', light: '#5c6373' };
  const floatY = skeleton.frame % 2 === 0 ? -1.4 : -2.2;

  withBackTransform(ctx, skeleton, () => {
    const w = dir === 'side' ? 7.6 : dir === 'up' ? 11.4 : 15.2;
    const h = 9.8;
    const x = dir === 'side' ? -4.2 : -w * 0.5;
    const y = -5.0 + floatY;

    // Rabbit-ear TV antennas on top
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.45, y);
    ctx.lineTo(x + w * 0.15, y - 3.6);
    ctx.moveTo(x + w * 0.55, y);
    ctx.lineTo(x + w * 0.85, y - 3.6);
    ctx.stroke();

    // Beige/silver CRT box casing
    drawCelRoundedRect(ctx, x, y, w, h, 2.2, back.primary, o, OUTLINE_W);

    if (dir !== 'down') {
      // Glowing green phosphor screen + tuning knobs
      const sw = dir === 'side' ? w - 2.4 : w - 4.8;
      drawCelRoundedRect(ctx, x + 1.4, y + 1.4, sw, h - 2.8, 1.4, screen, o, 0.8);
      if (dir === 'up') {
        drawCelEllipse(ctx, x + w - 1.8, y + 3.2, 0.85, 0.85, dial, o, 0.6);
        drawCelEllipse(ctx, x + w - 1.8, y + 6.0, 0.85, 0.85, dial, o, 0.6);
      }
    }
  });
});

// 33. Skateboard strapped across the back
registerBackRenderer('strapped_skateboard', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  const grip = back.secondary ?? { base: '#2b2d36', shadow: '#14151c', light: '#4d5161' };

  withBackTransform(ctx, skeleton, () => {
    ctx.save();
    ctx.translate(dir === 'side' ? -1.8 : 0, 0);
    ctx.rotate(dir === 'side' ? -0.18 : 0.34);

    // Skateboard deck
    drawCelRoundedRect(ctx, -2.8, -9.2, 5.6, 18.4, 2.6, back.primary, o, OUTLINE_W);
    // Center deck stripe
    drawCelRoundedRect(ctx, -1.1, -7.6, 2.2, 15.2, 0.8, back.accent, o, 0.65);

    // Trucks & 4 urethane wheels
    drawCelRoundedRect(ctx, -3.6, -5.6, 7.2, 1.6, 0.5, palette.metal, o, 0.75);
    drawCelRoundedRect(ctx, -3.6, 4.0, 7.2, 1.6, 0.5, palette.metal, o, 0.75);
    const wheelY = [-6.2, -3.4, 3.4, 6.2];
    for (let i = 0; i < wheelY.length; i += 1) {
      const wy = wheelY[i]!;
      drawCelEllipse(ctx, -3.6, wy, 1.1, 1.3, grip, o, 0.65);
      drawCelEllipse(ctx, 3.6, wy, 1.1, 1.3, grip, o, 0.65);
    }

    ctx.restore();
  });
});
