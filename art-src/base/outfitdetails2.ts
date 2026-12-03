// base/outfitDetailsBatch2.ts — Batch 2 (Outfits 13–24)

import {
  type DetailedOutfitDef,
  clipOutfitTorso,
  drawOutfitArmSleeve,
  drawOutfitPantsLeg,
  registerOutfitRenderer,
  withOutfitTorso,
} from './outfitDetails';
import type { ToneRamp } from './palette';
import {
  drawCelBarrel,
  drawCelCapsule,
  drawCelEllipse,
  drawCelRoundedRect,
} from './shapes';

// ============================================================================
// BATCH 2 CATALOG (OUTFITS 13–24)
// ============================================================================

export const OUTFITS_BATCH_2: readonly DetailedOutfitDef[] = [
  {
    id: 113,
    name: 'Cropped Hoodie & Joggers',
    rarity: 'common',
    unlockLevel: 3,
    kind: 'jacket',
    patternId: 'cropped_hoodie_joggers',
    primary: { base: '#e88a9e', shadow: '#bd6276', light: '#ffb3c4' },
    accent: { base: '#ffd9e2', shadow: '#deb2bc', light: '#ffffff' },
    legRamp: { base: '#3d4252', shadow: '#242733', light: '#5c637a' },
  },
  {
    id: 114,
    name: 'Open Flannel & Tank Top',
    rarity: 'common',
    unlockLevel: 4,
    kind: 'jacket',
    patternId: 'flannel_tank',
    primary: { base: '#c94238', shadow: '#992820', light: '#e8665d' },
    accent: { base: '#2b282e', shadow: '#141217', light: '#4d4854' },
    secondary: { base: '#e8b954', shadow: '#bd8f31', light: '#ffd478' },
    legRamp: { base: '#4c6d94', shadow: '#324b69', light: '#6c8eb8' },
  },
  {
    id: 115,
    name: 'Tailored Blazer & Slacks',
    rarity: 'rare',
    unlockLevel: 7,
    kind: 'jacket',
    patternId: 'tailored_blazer',
    primary: { base: '#323c52', shadow: '#1c2230', light: '#4e5c7d' },
    accent: { base: '#f5f2eb', shadow: '#d4cfc4', light: '#ffffff' },
    legRamp: { base: '#323c52', shadow: '#1c2230', light: '#4e5c7d' },
  },
  {
    id: 116,
    name: 'Cozy Onesie Romper',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'mannequin',
    patternId: 'cozy_onesie_romper',
    primary: { base: '#99d1c4', shadow: '#6da89a', light: '#c2ede3' },
    accent: { base: '#f5ead6', shadow: '#d6c6ab', light: '#ffffff' },
    legRamp: { base: '#99d1c4', shadow: '#6da89a', light: '#c2ede3' },
  },
  {
    id: 117,
    name: 'Mesh Top & Wide Pants',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'tunic',
    patternId: 'mesh_wide_pants',
    primary: { base: '#292633', shadow: '#15131c', light: '#474259' },
    accent: { base: '#c982d9', shadow: '#9e5cb0', light: '#e8aaf5' },
    legRamp: { base: '#383445', shadow: '#1f1c29', light: '#575269' },
  },
  {
    id: 118,
    name: 'Moto Jacket & Slim Boots',
    rarity: 'rare',
    unlockLevel: 8,
    kind: 'jacket',
    patternId: 'moto_leather',
    primary: { base: '#26242b', shadow: '#121114', light: '#45414f' },
    accent: { base: '#d94858', shadow: '#ab2a38', light: '#f57886' },
    legRamp: { base: '#211f26', shadow: '#0e0d12', light: '#3d3a45' },
  },
  {
    id: 119,
    name: 'Apron Dungaree Dress',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'vest',
    patternId: 'apron_dungaree',
    primary: { base: '#5e82b0', shadow: '#3e5c82', light: '#82a6d4' },
    accent: { base: '#fff7ed', shadow: '#ded3c5', light: '#ffffff' },
    legRamp: { base: '#5e82b0', shadow: '#3e5c82', light: '#82a6d4' },
  },
  {
    id: 120,
    name: 'Ribbed Lounge Set',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'tunic',
    patternId: 'ribbed_lounge',
    primary: { base: '#c49a7c', shadow: '#9c7559', light: '#e3bc9f' },
    accent: { base: '#ebd5c3', shadow: '#c9b09b', light: '#fff2e8' },
    legRamp: { base: '#c49a7c', shadow: '#9c7559', light: '#e3bc9f' },
  },
  {
    id: 121,
    name: 'Workwear Coverall',
    rarity: 'common',
    unlockLevel: 4,
    kind: 'tunic',
    patternId: 'workwear_coverall',
    primary: { base: '#4a6b82', shadow: '#30495c', light: '#6c8fa8' },
    accent: { base: '#e08b3e', shadow: '#b56722', light: '#f7ad68' },
    legRamp: { base: '#4a6b82', shadow: '#30495c', light: '#6c8fa8' },
  },
  {
    id: 122,
    name: 'Rugby Polo & Chino Shorts',
    rarity: 'common',
    unlockLevel: 3,
    kind: 'tunic',
    patternId: 'rugby_polo',
    primary: { base: '#2e6b52', shadow: '#1b4735', light: '#4c8f73' },
    accent: { base: '#f5efe2', shadow: '#d4ccbc', light: '#ffffff' },
    secondary: { base: '#d99b38', shadow: '#ad7620', light: '#f5bc5d' },
    legRamp: { base: '#d4be98', shadow: '#ad9672', light: '#edd9b7' },
  },
  {
    id: 123,
    name: 'Windbreaker Anorak Set',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'jacket',
    patternId: 'windbreaker_anorak',
    primary: { base: '#3b999e', shadow: '#246e73', light: '#5ec2c7' },
    accent: { base: '#ff7847', shadow: '#cf5225', light: '#ffa07d' },
    legRamp: { base: '#2d3540', shadow: '#191e26', light: '#485363' },
  },
  {
    id: 124,
    name: 'Kimono Robe & Tunic',
    rarity: 'epic',
    unlockLevel: 10,
    kind: 'robe',
    patternId: 'kimono_robe',
    primary: { base: '#8c3b52', shadow: '#632335', light: '#b35670' },
    accent: { base: '#f0c96b', shadow: '#c49e41', light: '#ffe39e' },
    secondary: { base: '#f5efe6', shadow: '#d6cec0', light: '#ffffff' },
    legRamp: { base: '#363240', shadow: '#1f1c26', light: '#544e63' },
  },
];

// ============================================================================
// BATCH 2 RENDERERS (OUTFITS 13–24)
// ============================================================================

// 13. Cropped zip hoodie with high-waisted joggers
registerOutfitRenderer('cropped_hoodie_joggers', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const joggers = outfit.legRamp ?? { base: '#3d4252', shadow: '#242733', light: '#5c637a' };
    const drawJog = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: joggers.shadow, shadow: joggers.shadow, light: joggers.base } : joggers;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.94, 2.35, ramp, o, outfit.accent);
      // Cuffed jogger ankle band
      const ax = hx + (fx - hx) * 0.9;
      const ay = hy + (fy - 1.6 - hy) * 0.9;
      drawCelEllipse(ctx, ax, ay, 2.1, 1.1, ramp, o, 0.75);
    };
    if (dir === 'side') {
      drawJog(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawJog(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawJog(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawJog(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx) => {
      // Midriff gap showing body skin below cropped hoodie hem
      const cropBotY = topY + (botY - topY) * 0.68;
      drawCelBarrel(ctx, cx, topY, cropBotY, topRx + 0.3, bellyRx + 0.5, bellyRx + 0.3, outfit.primary, o);
      // Ribbed cropped hem band
      drawCelRoundedRect(ctx, cx - bellyRx, cropBotY - 1.2, bellyRx * 2, 1.8, 0.7, outfit.accent, o, 0.75);
      if (dir === 'down') {
        ctx.strokeStyle = o;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(cx, topY + 0.5);
        ctx.lineTo(cx, cropBotY + 0.4);
        ctx.stroke();
      }
    });
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.84, 2.0, outfit.primary, o, outfit.accent);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.84, 2.0, outfit.primary, o, outfit.accent);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.84, 2.0, outfit.primary, o, outfit.accent);
    }
  },
});

// 14. Flannel overshirt worn open over a graphic tank top
registerOutfitRenderer('flannel_tank', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const denim = outfit.legRamp ?? { base: '#4c6d94', shadow: '#324b69', light: '#6c8eb8' };
    const drawLeg = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: denim.shadow, shadow: denim.shadow, light: denim.base } : denim;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.94, 2.45, ramp, o, palette.harness);
    };
    if (dir === 'side') {
      drawLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const gold = outfit.secondary ?? outfit.accent;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      // Dark graphic tank top underneath
      drawCelBarrel(ctx, cx, topY, botY + 0.6, topRx * 0.85, bellyRx * 0.82, botRx * 0.82, outfit.accent, o);
      if (dir !== 'up') {
        drawCelEllipse(ctx, cx + (dir === 'side' ? 1.8 : 0), topY + 6.4, 1.8, 1.8, gold, o, 0.65);
      }
      // Open plaid flannel panels on sides
      const pw = dir === 'side' ? bellyRx * 1.25 : bellyRx * 0.52;
      drawCelRoundedRect(ctx, cx - bellyRx - 0.3, topY, pw, botY - topY + 0.6, 1.2, outfit.primary, o, 0.85);
      if (dir !== 'side') {
        drawCelRoundedRect(ctx, cx + bellyRx - pw + 0.3, topY, pw, botY - topY + 0.6, 1.2, outfit.primary, o, 0.85);
      }
    });
    // Flannel sleeves rolled slightly above wrist
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.72, 2.0, outfit.primary, o);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.72, 2.0, outfit.primary, o);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.72, 2.0, outfit.primary, o);
    }
  },
});

// 15. Tailored blazer paired with casual sneakers and relaxed slacks
registerOutfitRenderer('tailored_blazer', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const slacks = outfit.legRamp ?? outfit.primary;
    const sneaks: ToneRamp = { base: '#f5f2eb', shadow: '#cfc9bc', light: '#ffffff' };
    const drawSlack = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: slacks.shadow, shadow: slacks.shadow, light: slacks.base } : slacks;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.95, 2.45, ramp, o, sneaks);
    };
    if (dir === 'side') {
      drawSlack(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawSlack(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawSlack(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawSlack(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      drawCelBarrel(ctx, cx, topY, botY + 0.6, topRx + 0.4, bellyRx + 0.5, botRx + 0.6, outfit.primary, o);
      if (dir !== 'up') {
        // Crisp white shirt V-neck & blazer lapels
        ctx.fillStyle = outfit.accent.base;
        ctx.beginPath();
        ctx.moveTo(cx - 2.2, topY + 0.4);
        ctx.lineTo(cx + 2.2, topY + 0.4);
        ctx.lineTo(cx, topY + 6.2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = o;
        ctx.lineWidth = 0.75;
        ctx.stroke();
      }
    });
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.84, 2.0, outfit.primary, o, outfit.accent);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.84, 2.0, outfit.primary, o, outfit.accent);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.84, 2.0, outfit.primary, o, outfit.accent);
    }
  },
});

// 16. Cozy onesie romper with cuffed ankles and wrists
registerOutfitRenderer('cozy_onesie_romper', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const romper = outfit.legRamp ?? outfit.primary;
    const drawRomperLeg = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: romper.shadow, shadow: romper.shadow, light: romper.base } : romper;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.86, 2.6, ramp, o);
      // Cream ribbed ankle cuff
      const ax = hx + (fx - hx) * 0.86;
      const ay = hy + (fy - 1.6 - hy) * 0.86;
      drawCelRoundedRect(ctx, ax - 2.5, ay - 0.8, 5.0, 1.8, 0.7, outfit.accent, o, 0.75);
    };
    if (dir === 'side') {
      drawRomperLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawRomperLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawRomperLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawRomperLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      drawCelBarrel(ctx, cx, topY, botY + 0.8, topRx + 0.3, bellyRx + 0.8, botRx + 0.8, outfit.primary, o);
      drawCelRoundedRect(ctx, cx - topRx * 0.75, topY - 0.5, topRx * 1.5, 1.8, 0.8, outfit.accent, o, 0.75);
    });
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.84, 2.05, outfit.primary, o, outfit.accent);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.84, 2.05, outfit.primary, o, outfit.accent);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.84, 2.05, outfit.primary, o, outfit.accent);
    }
  },
});

// 17. Mesh long-sleeve top layered under a camisole and wide-leg pants
registerOutfitRenderer('mesh_wide_pants', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const wide = outfit.legRamp ?? { base: '#383445', shadow: '#1f1c29', light: '#575269' };
    const drawWideLeg = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: wide.shadow, shadow: wide.shadow, light: wide.base } : wide;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.95, 2.85, ramp, o, ramp);
    };
    if (dir === 'side') {
      drawWideLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawWideLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawWideLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawWideLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      // Dark mesh base
      drawCelBarrel(ctx, cx, topY, botY + 0.6, topRx, bellyRx, botRx, outfit.primary, o);
      // Lavender camisole front panel
      drawCelRoundedRect(ctx, cx - bellyRx * 0.68, topY + 2.6, bellyRx * 1.36, botY - topY - 2.2, 1.2, outfit.accent, o, 0.75);
      // Mesh cross-grid marks on sides
      clipOutfitTorso(ctx, skeleton, (icx, itopY, ibotY, irx) => {
        ctx.strokeStyle = outfit.accent.base;
        ctx.lineWidth = 0.5;
        for (let y = itopY + 2.0; y < ibotY; y += 2.6) {
          ctx.beginPath();
          ctx.moveTo(icx - irx, y);
          ctx.lineTo(icx - irx * 0.4, y + 1.8);
          ctx.moveTo(icx + irx * 0.4, y);
          ctx.lineTo(icx + irx, y + 1.8);
          ctx.stroke();
        }
      });
    });
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.86, 1.95, outfit.primary, o, outfit.accent);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.86, 1.95, outfit.primary, o, outfit.accent);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.86, 1.95, outfit.primary, o, outfit.accent);
    }
  },
});

// 18. Moto leather jacket with dark slim pants and boots
registerOutfitRenderer('moto_leather', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const slim = outfit.legRamp ?? outfit.primary;
    const boot: ToneRamp = { base: '#38323d', shadow: '#1e1a24', light: '#595061' };
    const drawMotoLeg = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: slim.shadow, shadow: slim.shadow, light: slim.base } : slim;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.94, 2.2, ramp, o, boot);
      // Tall moto boot cuff
      const bx = hx + (fx - hx) * 0.72;
      const by = hy + (fy - 1.6 - hy) * 0.72;
      drawCelCapsule(ctx, bx, by, fx, fy - 1.5, 2.35, boot, o, 0.85);
    };
    if (dir === 'side') {
      drawMotoLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawMotoLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawMotoLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawMotoLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      drawCelBarrel(ctx, cx, topY, botY + 0.5, topRx + 0.4, bellyRx + 0.6, botRx + 0.3, outfit.primary, o);
      // Asymmetric moto zipper + red stripe accent
      drawCelRoundedRect(ctx, cx - bellyRx, botY - 2.2, bellyRx * 2, 1.8, 0.6, outfit.accent, o, 0.75);
      if (dir !== 'up') {
        ctx.strokeStyle = palette.metal.base;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(cx - 1.8, topY + 1.0);
        ctx.lineTo(cx + 1.6, botY - 1.8);
        ctx.stroke();
      }
    });
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.85, 2.05, outfit.primary, o, outfit.accent);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.85, 2.05, outfit.primary, o, outfit.accent);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.85, 2.05, outfit.primary, o, outfit.accent);
    }
  },
});

// 19. Apron-front dungaree dress over a ruffled blouse
registerOutfitRenderer('apron_dungaree', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const dress = outfit.legRamp ?? outfit.primary;
    withOutfitTorso(ctx, skeleton, (cx, _topY, botY, _topRx, _bellyRx, botRx) => {
      const dw = dir === 'side' ? botRx + 2.0 : botRx + 3.2;
      ctx.beginPath();
      ctx.moveTo(cx - dw * 0.76, botY - 0.8);
      ctx.lineTo(cx + dw * 0.76, botY - 0.8);
      ctx.lineTo(cx + dw, botY + 4.8);
      ctx.lineTo(cx - dw, botY + 4.8);
      ctx.closePath();
      ctx.fillStyle = dress.base;
      ctx.fill();
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.9;
      ctx.stroke();
      // Apron pocket on front/back
      if (dir !== 'side') {
        drawCelRoundedRect(ctx, cx - 3.6, botY + 0.6, 7.2, 2.6, 0.7, dress, o, 0.7);
      }
    });
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      // Ruffled white blouse base
      drawCelBarrel(ctx, cx, topY, botY, topRx + 0.4, bellyRx + 0.5, botRx + 0.5, outfit.accent, o);
      // Dungaree bib & shoulder straps
      drawCelRoundedRect(ctx, cx - bellyRx * 0.75, topY + 3.6, bellyRx * 1.5, botY - topY - 3.2, 1.2, outfit.primary, o, 0.85);
      drawCelRoundedRect(ctx, cx - bellyRx * 0.65, topY, 2.0, 4.4, 0.5, outfit.primary, o, 0.8);
      if (dir !== 'side') {
        drawCelRoundedRect(ctx, cx + bellyRx * 0.65 - 2.0, topY, 2.0, 4.4, 0.5, outfit.primary, o, 0.8);
      }
    });
    // Ruffled white puff sleeves
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.55, 2.35, outfit.accent, o);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.55, 2.35, outfit.accent, o);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.55, 2.35, outfit.accent, o);
    }
  },
});

// 20. Matchy-matchy lounge set (ribbed knit top and wide pants)
registerOutfitRenderer('ribbed_lounge', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const pants = outfit.legRamp ?? outfit.primary;
    const drawLounge = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: pants.shadow, shadow: pants.shadow, light: pants.base } : pants;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.94, 2.7, ramp, o, outfit.accent);
    };
    if (dir === 'side') {
      drawLounge(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawLounge(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawLounge(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawLounge(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      drawCelBarrel(ctx, cx, topY, botY, topRx, bellyRx, botRx, outfit.primary, o);
      clipOutfitTorso(ctx, skeleton, (icx, itopY, ibotY, irx) => {
        ctx.strokeStyle = outfit.primary.shadow;
        ctx.lineWidth = 0.65;
        for (let x = icx - irx + 1.5; x <= icx + irx - 1.5; x += 2.2) {
          ctx.beginPath();
          ctx.moveTo(x, itopY);
          ctx.lineTo(x, ibotY);
          ctx.stroke();
        }
      });
    });
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.85, 2.0, outfit.primary, o, outfit.accent);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.85, 2.0, outfit.primary, o, outfit.accent);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.85, 2.0, outfit.primary, o, outfit.accent);
    }
  },
});

// 21. Utility workwear coverall with rolled-up sleeves
registerOutfitRenderer('workwear_coverall', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const cover = outfit.legRamp ?? outfit.primary;
    const drawCoverLeg = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: cover.shadow, shadow: cover.shadow, light: cover.base } : cover;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.94, 2.55, ramp, o, palette.harness);
      // Utility ruler pocket on leg
      const mx = hx + (fx - hx) * 0.5;
      const my = hy + (fy - hy) * 0.5;
      drawCelRoundedRect(ctx, mx - 1.1, my - 1.6, 2.2, 3.2, 0.4, ramp, o, 0.65);
    };
    if (dir === 'side') {
      drawCoverLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawCoverLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawCoverLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawCoverLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      drawCelBarrel(ctx, cx, topY, botY + 0.6, topRx + 0.3, bellyRx + 0.7, botRx + 0.6, outfit.primary, o);
      // Workwear waist belt + orange tool loop
      drawCelRoundedRect(ctx, cx - bellyRx, botY - 2.6, bellyRx * 2, 1.8, 0.6, outfit.accent, o, 0.75);
      if (dir !== 'up') {
        drawCelRoundedRect(ctx, cx - bellyRx + 1.2, topY + 3.4, 2.8, 2.2, 0.4, outfit.primary, o, 0.7);
      }
    });
    // Rolled-up sleeves
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.62, 2.15, outfit.primary, o, outfit.accent);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.62, 2.15, outfit.primary, o, outfit.accent);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.62, 2.15, outfit.primary, o, outfit.accent);
    }
  },
});

// 22. Preppy rugby polo shirt with chino shorts
registerOutfitRenderer('rugby_polo', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const shorts = outfit.legRamp ?? { base: '#d4be98', shadow: '#ad9672', light: '#edd9b7' };
    const drawShort = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: shorts.shadow, shadow: shorts.shadow, light: shorts.base } : shorts;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.48, 2.5, ramp, o);
    };
    if (dir === 'side') {
      drawShort(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawShort(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawShort(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawShort(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const stripe = outfit.secondary ?? outfit.accent;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      drawCelBarrel(ctx, cx, topY, botY + 0.5, topRx, bellyRx, botRx, outfit.primary, o);
      // Classic rugby horizontal stripes
      clipOutfitTorso(ctx, skeleton, (icx, itopY, ibotY, irx) => {
        ctx.fillStyle = outfit.accent.base;
        ctx.fillRect(icx - irx - 2, itopY + 3.8, (irx + 2) * 2, 1.6);
        ctx.fillStyle = stripe.base;
        ctx.fillRect(icx - irx - 2, itopY + 7.4, (irx + 2) * 2, 1.6);
        if (ibotY - itopY > 11) {
          ctx.fillStyle = outfit.accent.base;
          ctx.fillRect(icx - irx - 2, itopY + 11.0, (irx + 2) * 2, 1.5);
        }
      });
      // White polo collar
      drawCelRoundedRect(ctx, cx - topRx * 0.72, topY - 0.5, topRx * 1.44, 1.8, 0.8, outfit.accent, o, 0.75);
      if (dir === 'down') {
        drawCelEllipse(ctx, cx - 2.6, topY + 4.6, 1.1, 1.1, stripe, o, 0.6);
      }
    });
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.56, 2.0, outfit.primary, o, outfit.accent);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.56, 2.0, outfit.primary, o, outfit.accent);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.56, 2.0, outfit.primary, o, outfit.accent);
    }
  },
});

// 23. Windbreaker anorak with drawstring track pants
registerOutfitRenderer('windbreaker_anorak', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const track = outfit.legRamp ?? { base: '#2d3540', shadow: '#191e26', light: '#485363' };
    const drawTrackLeg = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: track.shadow, shadow: track.shadow, light: track.base } : track;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.94, 2.45, ramp, o, outfit.accent);
    };
    if (dir === 'side') {
      drawTrackLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawTrackLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawTrackLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawTrackLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      drawCelBarrel(ctx, cx, topY, botY + 0.6, topRx + 0.4, bellyRx + 0.8, botRx + 0.6, outfit.primary, o);
      // Color-blocked coral anorak chest/kangaroo pocket
      drawCelRoundedRect(ctx, cx - bellyRx * 0.72, topY + 6.4, bellyRx * 1.44, 4.6, 1.2, outfit.accent, o, 0.8);
      if (dir !== 'up') {
        // Half-zip placket & drawstring cords
        ctx.strokeStyle = o;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(cx, topY + 0.5);
        ctx.lineTo(cx, topY + 6.4);
        ctx.stroke();
      }
    });
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.85, 2.05, outfit.primary, o, outfit.accent);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.85, 2.05, outfit.primary, o, outfit.accent);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.85, 2.05, outfit.primary, o, outfit.accent);
    }
  },
});

// 24. Kimono-style open robe over a simple tunic and trousers
registerOutfitRenderer('kimono_robe', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const pants = outfit.legRamp ?? { base: '#363240', shadow: '#1f1c26', light: '#544e63' };
    const drawPant = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: pants.shadow, shadow: pants.shadow, light: pants.base } : pants;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.94, 2.5, ramp, o, outfit.accent);
    };
    if (dir === 'side') {
      drawPant(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawPant(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawPant(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawPant(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const inner = outfit.secondary ?? { base: '#f5efe6', shadow: '#d6cec0', light: '#ffffff' };
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      // Inner cream tunic
      drawCelBarrel(ctx, cx, topY, botY + 1.0, topRx, bellyRx, botRx, inner, o);
      // Open kimono robe panels + gold obi sash
      const pw = dir === 'side' ? bellyRx * 1.3 : bellyRx * 0.56;
      drawCelRoundedRect(ctx, cx - bellyRx - 0.5, topY + 0.4, pw, botY - topY + 2.2, 1.4, outfit.primary, o, 0.9);
      if (dir !== 'side') {
        drawCelRoundedRect(ctx, cx + bellyRx - pw + 0.5, topY + 0.4, pw, botY - topY + 2.2, 1.4, outfit.primary, o, 0.9);
      }
      drawCelRoundedRect(ctx, cx - bellyRx - 0.8, botY - 3.2, (bellyRx + 0.8) * 2, 2.4, 0.8, outfit.accent, o, 0.85);
    });
    // Wide kimono sleeves
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.72, 2.45, outfit.primary, o, outfit.accent);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.72, 2.45, outfit.primary, o, outfit.accent);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.72, 2.45, outfit.primary, o, outfit.accent);
    }
  },
});
