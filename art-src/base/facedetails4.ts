// base/faceDetailsBatch4.ts — Batch 4 (Faces 31–33)

import {
  type DetailedFaceDef,
  registerFaceRenderer,
  withFaceTransform,
} from './faceDetails';

// ============================================================================
// BATCH 4 CATALOG (FACES 31–33)
// ============================================================================

export const FACES_BATCH_4: readonly DetailedFaceDef[] = [
  {
    id: 131,
    name: 'Unimpressed (-_-)',
    rarity: 'common',
    unlockLevel: 1,
    kind: 'dots',
    patternId: 'unimpressed_flat',
    accent: '#7a7280',
  },
  {
    id: 132,
    name: 'Nervously Sweating',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'fierce',
    patternId: 'nervous_cooked',
    accent: '#6edbff',
    secondary: '#d97a8c',
  },
  {
    id: 133,
    name: 'Red Laser Eyes',
    rarity: 'epic',
    unlockLevel: 15,
    kind: 'fierce',
    patternId: 'red_laser_eyes',
    accent: '#ff2436',
    secondary: '#fff5b8',
  },
];

// ============================================================================
// BATCH 4 RENDERERS (FACES 31–33)
// ============================================================================

// 31. Unimpressed flat line (-_-)
registerFaceRenderer('unimpressed_flat', (ctx, skeleton, _face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';

    if (isSide) {
      // Single deadpan horizontal eye line
      ctx.beginPath();
      ctx.moveTo(-1.1, -0.7);
      ctx.lineTo(2.4, -0.7);
      ctx.stroke();
    } else {
      // Twin perfectly flat horizontal eye lines
      ctx.beginPath();
      ctx.moveTo(-5.4, -0.7);
      ctx.lineTo(-2.0, -0.7);
      ctx.moveTo(2.0, -0.7);
      ctx.lineTo(5.4, -0.7);
      ctx.stroke();
    }

    // Flat unbothered mouth line
    const mx = isSide ? 1.5 : 0;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(mx - 2.1, 2.5);
    ctx.lineTo(mx + 2.1, 2.5);
    ctx.stroke();
  });
});

// 32. Nervously sweating ("cooked") face
registerFaceRenderer('nervous_cooked', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;

    // Tense worried eyes with upturned inner brows
    const drawWorriedEye = (ex: number, browSlope: number): void => {
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 1.9, -2.9 - browSlope);
      ctx.lineTo(ex + 1.9, -2.9 + browSlope);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(ex, -0.7, 1.85, 1.75, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tiny nervous darting pupil
      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.arc(ex + 0.35, -0.5, 0.65, 0, Math.PI * 2);
      ctx.fill();
    };

    if (isSide) {
      drawWorriedEye(0.8, -0.5);
    } else {
      drawWorriedEye(-3.6, 0.55);
      drawWorriedEye(3.6, -0.55);
    }

    // Clenched grimacing teeth / wavy nervous mouth
    const mx = isSide ? 1.5 : 0;
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mx - 2.4, 2.5);
    ctx.quadraticCurveTo(mx - 1.2, 1.7, mx, 2.5);
    ctx.quadraticCurveTo(mx + 1.2, 3.3, mx + 2.4, 2.5);
    ctx.stroke();

    // Oversized anime sweat drop sliding down temple
    const dropShift = (skeleton.frame % 2) * 0.45;
    const sx = isSide ? -2.6 : 6.4;
    const sy = -3.4 + dropShift;
    ctx.fillStyle = face.accent;
    ctx.strokeStyle = '#2d8db8';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 2.2);
    ctx.quadraticCurveTo(sx + 1.7, sy + 0.5, sx, sy + 2.1);
    ctx.quadraticCurveTo(sx - 1.7, sy + 0.5, sx, sy - 2.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(sx - 0.45, sy + 0.35, 0.38, 0, Math.PI * 2);
    ctx.fill();
  });
});

// 33. Glowing red laser eyes
registerFaceRenderer('red_laser_eyes', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    const red = face.accent;
    const core = face.secondary ?? '#fff5b8';

    const drawLaserEye = (ex: number): void => {
      // Soft outer crimson aura
      ctx.save();
      ctx.globalAlpha = 0.38;
      ctx.fillStyle = red;
      ctx.beginPath();
      ctx.arc(ex, -0.8, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Sharp horizontal + diagonal lens-flare rays
      ctx.fillStyle = red;
      ctx.beginPath();
      ctx.moveTo(ex - 6.8, -0.8);
      ctx.lineTo(ex, -1.75);
      ctx.lineTo(ex + 6.8, -0.8);
      ctx.lineTo(ex, 0.15);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(ex, -4.6);
      ctx.lineTo(ex + 0.9, -0.8);
      ctx.lineTo(ex, 3.0);
      ctx.lineTo(ex - 0.9, -0.8);
      ctx.closePath();
      ctx.fill();

      // White-hot laser eye core
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(ex, -0.8, 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex, -0.8, 0.65, 0, Math.PI * 2);
      ctx.fill();
    };

    // Intense furrowed brows
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    if (isSide) {
      ctx.beginPath();
      ctx.moveTo(-1.2, -3.1);
      ctx.lineTo(2.4, -1.9);
      ctx.stroke();
      drawLaserEye(0.9);
    } else {
      ctx.beginPath();
      ctx.moveTo(-5.8, -3.1);
      ctx.lineTo(-1.8, -1.8);
      ctx.moveTo(5.8, -3.1);
      ctx.lineTo(1.8, -1.8);
      ctx.stroke();
      drawLaserEye(-3.6);
      drawLaserEye(3.6);
    }

    // Menacing flat smirk
    const mx = isSide ? 1.5 : 0;
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(mx - 2.1, 2.7);
    ctx.quadraticCurveTo(mx, 2.2, mx + 2.1, 2.7);
    ctx.stroke();
  });
});
