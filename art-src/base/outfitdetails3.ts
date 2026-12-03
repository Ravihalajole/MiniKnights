// base/outfitDetailsBatch3.ts — Batch 3 (Outfits 25–35)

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
  OUTLINE_W,
  drawCelBarrel,
  drawCelCapsule,
  drawCelEllipse,
  drawCelRoundedRect,
} from './shapes';

// ============================================================================
// BATCH 3 CATALOG (OUTFITS 25–35)
// ============================================================================

export const OUTFITS_BATCH_3: readonly DetailedOutfitDef[] = [
  {
    id: 125,
    name: 'Quilted Liner & Corduroys',
    rarity: 'common',
    unlockLevel: 4,
    kind: 'jacket',
    patternId: 'quilted_corduroys',
    primary: { base: '#637d5c', shadow: '#44593e', light: '#85a17d' },
    accent: { base: '#e8d8b8', shadow: '#c7b593', light: '#fff2d9' },
    legRamp: { base: '#b87d4b', shadow: '#8f5c31', light: '#d99e6c' },
  },
  {
    id: 126,
    name: 'Racer Jacket & Joggers',
    rarity: 'rare',
    unlockLevel: 7,
    kind: 'jacket',
    patternId: 'racer_joggers',
    primary: { base: '#d9453b', shadow: '#ab2a22', light: '#f56e64' },
    accent: { base: '#f7c93b', shadow: '#d1a21b', light: '#ffe07d' },
    secondary: { base: '#2b3347', shadow: '#171c29', light: '#47526e' },
    legRamp: { base: '#2b3347', shadow: '#171c29', light: '#47526e' },
  },
  {
    id: 127,
    name: 'Cottagecore Blouse & Skirt',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'tunic',
    patternId: 'cottagecore_midi',
    primary: { base: '#faf2e4', shadow: '#dbd0bc', light: '#ffffff' },
    accent: { base: '#75a368', shadow: '#527a47', light: '#99c78b' },
    secondary: { base: '#f29eb0', shadow: '#d17589', light: '#ffc7d3' },
    legRamp: { base: '#87b579', shadow: '#5f8c52', light: '#add9a0' },
  },
  {
    id: 128,
    name: 'Sleeveless Hoodie & Shorts',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'vest',
    patternId: 'sleeveless_hoodie',
    primary: { base: '#576275', shadow: '#39414f', light: '#77849c' },
    accent: { base: '#e8c458', shadow: '#bfa039', light: '#ffe082' },
    legRamp: { base: '#3d4554', shadow: '#242933', light: '#5a6478' },
  },
  {
    id: 129,
    name: 'Sweater-Vest & Button-Up',
    rarity: 'common',
    unlockLevel: 4,
    kind: 'vest',
    patternId: 'sweater_vest_shirt',
    primary: { base: '#496a8c', shadow: '#2e4761', light: '#6a8eb3' },
    accent: { base: '#f7f4eb', shadow: '#d6d0c3', light: '#ffffff' },
    secondary: { base: '#c94c4c', shadow: '#9e3131', light: '#e87272' },
    legRamp: { base: '#4d4642', shadow: '#302b28', light: '#6e645e' },
  },
  {
    id: 130,
    name: 'Y2K Baby Tee & Baggy Jeans',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'tunic',
    patternId: 'y2k_baby_tee',
    primary: { base: '#ff9ec2', shadow: '#d67499', light: '#ffc7dc' },
    accent: { base: '#ffffff', shadow: '#dce2eb', light: '#ffffff' },
    legRamp: { base: '#5c84b5', shadow: '#3d5e87', light: '#80a8d9' },
  },
  {
    id: 131,
    name: 'Poncho Cape & Base Layers',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'poncho',
    patternId: 'poncho_cape',
    primary: { base: '#b86342', shadow: '#8c4428', light: '#db8563' },
    accent: { base: '#ebd5b0', shadow: '#c7b089', light: '#fff0d4' },
    secondary: { base: '#3b373d', shadow: '#221f24', light: '#59545c' },
    legRamp: { base: '#3b373d', shadow: '#221f24', light: '#59545c' },
  },
  {
    id: 132,
    name: 'Carpenter Jeans & Pocket Tee',
    rarity: 'common',
    unlockLevel: 3,
    kind: 'tunic',
    patternId: 'carpenter_pocket_tee',
    primary: { base: '#f2ece1', shadow: '#d4ccc0', light: '#ffffff' },
    accent: { base: '#42668f', shadow: '#294566', light: '#648ab5' },
    legRamp: { base: '#6287b0', shadow: '#416085', light: '#86abd4' },
  },
  {
    id: 133,
    name: 'Minimalist Monochrome Set',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'tunic',
    patternId: 'monochrome_minimal',
    primary: { base: '#d9d6cf', shadow: '#b5b2aa', light: '#f2f0eb' },
    accent: { base: '#2b2a2e', shadow: '#141317', light: '#4c4a52' },
    legRamp: { base: '#2b2a2e', shadow: '#141317', light: '#4c4a52' },
  },
  {
    id: 134,
    name: 'Cheer Pleated Skirt & Top',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'tunic',
    patternId: 'cheer_uniform',
    primary: { base: '#ffffff', shadow: '#dce2eb', light: '#ffffff' },
    accent: { base: '#e84863', shadow: '#bd2b44', light: '#ff7d93' },
    secondary: { base: '#3d68b8', shadow: '#244585', light: '#628ee0' },
    legRamp: { base: '#e84863', shadow: '#bd2b44', light: '#ff7d93' },
  },
  {
    id: 135,
    name: 'Rain Poncho & Boots',
    rarity: 'common',
    unlockLevel: 3,
    kind: 'poncho',
    patternId: 'rain_poncho_boots',
    primary: { base: '#f5cc3b', shadow: '#cfa51b', light: '#ffe378' },
    accent: { base: '#fff7c2', shadow: '#e0d489', light: '#ffffff' },
    legRamp: { base: '#3d4554', shadow: '#242933', light: '#5a6478' },
  },
];

// ============================================================================
// BATCH 3 RENDERERS (OUTFITS 25–35)
// ============================================================================

// 25. Quilted liner jacket with loose corduroys
registerOutfitRenderer('quilted_corduroys', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const cord = outfit.legRamp ?? { base: '#b87d4b', shadow: '#8f5c31', light: '#d99e6c' };
    const drawCordLeg = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: cord.shadow, shadow: cord.shadow, light: cord.base } : cord;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.94, 2.65, ramp, o, palette.harness);
      // Corduroy vertical wale rib line
      ctx.strokeStyle = cord.shadow;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(hx, hy + 1.0);
      ctx.lineTo(fx, fy - 2.0);
      ctx.stroke();
    };
    if (dir === 'side') {
      drawCordLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawCordLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawCordLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawCordLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      drawCelBarrel(ctx, cx, topY, botY + 0.5, topRx + 0.3, bellyRx + 0.7, botRx + 0.5, outfit.primary, o);
      // Diamond quilted stitching
      clipOutfitTorso(ctx, skeleton, (icx, itopY, ibotY, irx) => {
        ctx.strokeStyle = outfit.primary.shadow;
        ctx.lineWidth = 0.65;
        for (let y = itopY - 4; y < ibotY + 6; y += 4.2) {
          ctx.beginPath();
          ctx.moveTo(icx - irx - 2, y);
          ctx.lineTo(icx + irx + 2, y + 4.2);
          ctx.moveTo(icx - irx - 2, y + 4.2);
          ctx.lineTo(icx + irx + 2, y);
          ctx.stroke();
        }
      });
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

// 26. Racer-style jacket with color-blocked panels and joggers
registerOutfitRenderer('racer_joggers', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const jog = outfit.legRamp ?? outfit.primary;
    const drawRacerLeg = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: jog.shadow, shadow: jog.shadow, light: jog.base } : jog;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.94, 2.4, ramp, o, outfit.accent);
      ctx.strokeStyle = outfit.accent.base;
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(hx, hy + 1.0);
      ctx.lineTo(fx, fy - 2.0);
      ctx.stroke();
    };
    if (dir === 'side') {
      drawRacerLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawRacerLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawRacerLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawRacerLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const navy = outfit.secondary ?? outfit.primary;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      drawCelBarrel(ctx, cx, topY, botY + 0.5, topRx + 0.3, bellyRx + 0.6, botRx + 0.5, outfit.primary, o);
      // Color-blocked yellow chest band & navy lower hem
      clipOutfitTorso(ctx, skeleton, (icx, itopY, ibotY, irx) => {
        ctx.fillStyle = outfit.accent.base;
        ctx.fillRect(icx - irx - 2, itopY + 4.4, (irx + 2) * 2, 2.8);
        ctx.fillStyle = navy.base;
        ctx.fillRect(icx - irx - 2, ibotY - 3.6, (irx + 2) * 2, 4.2);
      });
      drawCelRoundedRect(ctx, cx - topRx * 0.72, topY - 0.8, topRx * 1.44, 1.8, 0.7, outfit.accent, o, 0.75);
      if (dir !== 'up') {
        drawCelEllipse(ctx, cx + (dir === 'side' ? 1.8 : 0), topY + 5.8, 1.3, 1.3, navy, o, 0.6);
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

// 27. Cottagecore puff-sleeve blouse with tiered midi skirt
registerOutfitRenderer('cottagecore_midi', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const skirt = outfit.legRamp ?? outfit.accent;
    // Tiered midi skirt flowing down toward ankles
    withOutfitTorso(ctx, skeleton, (cx, _topY, botY, _topRx, _bellyRx, botRx) => {
      const topW = dir === 'side' ? botRx + 1.4 : botRx + 2.2;
      const botW = dir === 'side' ? botRx + 3.2 : botRx + 5.2;
      ctx.beginPath();
      ctx.moveTo(cx - topW, botY - 0.6);
      ctx.lineTo(cx + topW, botY - 0.6);
      ctx.lineTo(cx + botW, botY + 6.4);
      ctx.lineTo(cx - botW, botY + 6.4);
      ctx.closePath();
      ctx.fillStyle = skirt.base;
      ctx.fill();
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Tier ruffle line
      ctx.strokeStyle = skirt.shadow;
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(cx - topW * 0.92, botY + 3.0);
      ctx.lineTo(cx + topW * 0.92, botY + 3.0);
      ctx.stroke();
    });
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const blossom = outfit.secondary ?? outfit.accent;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      drawCelBarrel(ctx, cx, topY, botY, topRx, bellyRx, botRx, outfit.primary, o);
      // Green corset/waist sash & tiny flower sprigs
      drawCelRoundedRect(ctx, cx - bellyRx, botY - 2.4, bellyRx * 2, 2.2, 0.8, outfit.accent, o, 0.75);
      if (dir !== 'up') {
        ctx.fillStyle = blossom.base;
        ctx.beginPath();
        ctx.arc(cx - 2.4, topY + 5.2, 1.0, 0, Math.PI * 2);
        ctx.arc(cx + 2.4, topY + 6.8, 1.0, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    // Puffy cottagecore sleeves
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.58, 2.4, outfit.primary, o, outfit.accent);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.58, 2.4, outfit.primary, o, outfit.accent);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.58, 2.4, outfit.primary, o, outfit.accent);
    }
  },
});

// 28. Sleeveless hoodie with athletic shorts
registerOutfitRenderer('sleeveless_hoodie', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const shorts = outfit.legRamp ?? { base: '#3d4554', shadow: '#242933', light: '#5a6478' };
    const drawShort = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: shorts.shadow, shadow: shorts.shadow, light: shorts.base } : shorts;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.46, 2.55, ramp, o);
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
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      drawCelBarrel(ctx, cx, topY, botY + 0.8, topRx + 0.4, bellyRx + 0.8, botRx + 0.7, outfit.primary, o);
      // Hoodie collar + gold drawcord accent
      drawCelRoundedRect(ctx, cx - topRx * 0.75, topY - 0.6, topRx * 1.5, 1.8, 0.8, outfit.accent, o, 0.75);
      if (dir === 'down') {
        ctx.strokeStyle = outfit.accent.base;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(cx - 1.5, topY + 1.2);
        ctx.lineTo(cx - 1.5, topY + 5.2);
        ctx.moveTo(cx + 1.5, topY + 1.2);
        ctx.lineTo(cx + 1.5, topY + 5.2);
        ctx.stroke();
      }
    });
    // Bare arms with athletic sweatband
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.75, 1.9, palette.body, o, outfit.accent);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.75, 1.9, palette.body, o, outfit.accent);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.75, 1.9, palette.body, o, outfit.accent);
    }
  },
});

// 29. Layered sweater-vest over a collared button-up shirt
registerOutfitRenderer('sweater_vest_shirt', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const pants = outfit.legRamp ?? { base: '#4d4642', shadow: '#302b28', light: '#6e645e' };
    const drawPant = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: pants.shadow, shadow: pants.shadow, light: pants.base } : pants;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.95, 2.4, ramp, o, palette.harness);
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
    const tie = outfit.secondary ?? outfit.accent;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      // Crisp white button-up shirt underneath
      drawCelBarrel(ctx, cx, topY, botY + 0.6, topRx, bellyRx, botRx, outfit.accent, o);
      // Sweater-vest body & V-neck opening
      drawCelRoundedRect(ctx, cx - bellyRx - 0.3, topY + 2.4, (bellyRx + 0.3) * 2, botY - topY - 2.0, 1.4, outfit.primary, o, 0.85);
      if (dir !== 'up') {
        // Shirt collar + red tie
        drawCelRoundedRect(ctx, cx - 2.6, topY - 0.4, 5.2, 2.2, 0.7, outfit.accent, o, 0.75);
        ctx.fillStyle = tie.base;
        ctx.beginPath();
        ctx.moveTo(cx - 0.9, topY + 1.6);
        ctx.lineTo(cx + 0.9, topY + 1.6);
        ctx.lineTo(cx + 1.2, topY + 6.6);
        ctx.lineTo(cx, topY + 7.8);
        ctx.lineTo(cx - 1.2, topY + 6.6);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = o;
        ctx.lineWidth = 0.65;
        ctx.stroke();
      }
    });
    // Button-up shirt sleeves with rolled cuffs
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.84, 1.95, outfit.accent, o, outfit.primary);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.84, 1.95, outfit.accent, o, outfit.primary);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.84, 1.95, outfit.accent, o, outfit.primary);
    }
  },
});

// 30. Y2K baby tee with low-rise baggy jeans
registerOutfitRenderer('y2k_baby_tee', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const baggy = outfit.legRamp ?? { base: '#5c84b5', shadow: '#3d5e87', light: '#80a8d9' };
    const drawBaggyLeg = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: baggy.shadow, shadow: baggy.shadow, light: baggy.base } : baggy;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.94, 2.85, ramp, o, outfit.accent);
      // Star patch on baggy jean knee
      const mx = hx + (fx - hx) * 0.55;
      const my = hy + (fy - hy) * 0.55;
      ctx.fillStyle = outfit.primary.base;
      ctx.beginPath();
      ctx.arc(mx, my, 1.15, 0, Math.PI * 2);
      ctx.fill();
    };
    if (dir === 'side') {
      drawBaggyLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawBaggyLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawBaggyLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawBaggyLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx) => {
      const cropY = topY + (botY - topY) * 0.66;
      drawCelBarrel(ctx, cx, topY, cropY, topRx + 0.1, bellyRx + 0.2, bellyRx, outfit.primary, o);
      // Contrast white ringer collar & sleeve trim
      drawCelRoundedRect(ctx, cx - topRx * 0.75, topY - 0.4, topRx * 1.5, 1.7, 0.7, outfit.accent, o, 0.7);
      if (dir !== 'up') {
        drawCelEllipse(ctx, cx + (dir === 'side' ? 1.6 : 0), topY + 4.8, 1.7, 1.4, outfit.accent, o, 0.65);
      }
    });
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.48, 1.95, outfit.primary, o, outfit.accent);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.48, 1.95, outfit.primary, o, outfit.accent);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.48, 1.95, outfit.primary, o, outfit.accent);
    }
  },
});

// 31. Poncho cape thrown over fitted base layers
registerOutfitRenderer('poncho_cape', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const baseLeg = outfit.legRamp ?? outfit.secondary ?? { base: '#3b373d', shadow: '#221f24', light: '#59545c' };
    const drawFittedLeg = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: baseLeg.shadow, shadow: baseLeg.shadow, light: baseLeg.base } : baseLeg;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.94, 2.25, ramp, o, baseLeg);
    };
    if (dir === 'side') {
      drawFittedLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawFittedLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawFittedLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawFittedLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette) {
    const o = palette.outline;
    const baseTop = outfit.secondary ?? { base: '#3b373d', shadow: '#221f24', light: '#59545c' };
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      drawCelBarrel(ctx, cx, topY, botY, topRx, bellyRx, botRx, baseTop, o);

      // Draped poncho cape covering shoulders and upper torso
      ctx.beginPath();
      ctx.moveTo(cx - topRx * 0.7, topY - 0.4);
      ctx.lineTo(cx + topRx * 0.7, topY - 0.4);
      ctx.lineTo(cx + bellyRx + 3.4, botY - 1.2);
      ctx.quadraticCurveTo(cx, botY + 1.6, cx - bellyRx - 3.4, botY - 1.2);
      ctx.closePath();
      ctx.fillStyle = outfit.primary.base;
      ctx.fill();

      // Cream woven trim band along poncho hem
      ctx.save();
      ctx.clip();
      ctx.fillStyle = outfit.accent.base;
      ctx.fillRect(cx - bellyRx - 4, botY - 2.4, (bellyRx + 4) * 2, 1.5);
      ctx.restore();

      ctx.strokeStyle = o;
      ctx.lineWidth = OUTLINE_W;
      ctx.lineJoin = 'round';
      ctx.stroke();
    });
  },
});

// 32. Carpenter jeans with a boxy pocket tee
registerOutfitRenderer('carpenter_pocket_tee', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const denim = outfit.legRamp ?? { base: '#6287b0', shadow: '#416085', light: '#86abd4' };
    const drawCarpLeg = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: denim.shadow, shadow: denim.shadow, light: denim.base } : denim;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.95, 2.55, ramp, o, palette.harness);
      // Carpenter hammer loop & side utility pocket
      const mx = hx + (fx - hx) * 0.48;
      const my = hy + (fy - hy) * 0.48;
      drawCelRoundedRect(ctx, mx - 1.3, my - 1.0, 2.6, 2.2, 0.4, ramp, o, 0.65);
      ctx.strokeStyle = denim.light;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(mx + (isFar ? -1.4 : 1.4), my + 1.4, 1.0, 0, Math.PI);
      ctx.stroke();
    };
    if (dir === 'side') {
      drawCarpLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawCarpLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawCarpLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawCarpLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      drawCelBarrel(ctx, cx, topY, botY + 1.0, topRx + 0.6, bellyRx + 1.1, botRx + 1.0, outfit.primary, o);
      if (dir !== 'up') {
        // Boxy chest pocket in denim/contrast tone
        const px = dir === 'side' ? cx + 2.4 : cx - 3.2;
        drawCelRoundedRect(ctx, px - 1.6, topY + 3.8, 3.2, 2.8, 0.5, outfit.accent, o, 0.75);
      }
    });
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.52, 2.1, outfit.primary, o);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.52, 2.1, outfit.primary, o);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.52, 2.1, outfit.primary, o);
    }
  },
});

// 33. Minimalist monochrome tunic and tapered pants
registerOutfitRenderer('monochrome_minimal', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const tapered = outfit.legRamp ?? outfit.accent;
    const drawTaperLeg = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: tapered.shadow, shadow: tapered.shadow, light: tapered.base } : tapered;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.95, 2.15, ramp, o, outfit.primary);
    };
    if (dir === 'side') {
      drawTaperLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawTaperLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawTaperLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawTaperLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      drawCelBarrel(ctx, cx, topY, botY + 1.2, topRx + 0.2, bellyRx + 0.4, botRx + 0.4, outfit.primary, o);
      // Clean minimalist charcoal trim band
      drawCelRoundedRect(ctx, cx - topRx * 0.72, topY - 0.4, topRx * 1.44, 1.5, 0.6, outfit.accent, o, 0.65);
      if (dir !== 'side') {
        ctx.strokeStyle = outfit.accent.base;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(cx, topY + 2.0);
        ctx.lineTo(cx, botY + 0.8);
        ctx.stroke();
      }
    });
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.78, 1.95, outfit.primary, o);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.78, 1.95, outfit.primary, o);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.78, 1.95, outfit.primary, o);
    }
  },
});

// 34. Cheer/pep rally pleated skirt with striped crew top
registerOutfitRenderer('cheer_uniform', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const skirt = outfit.legRamp ?? outfit.accent;
    const royal = outfit.secondary ?? outfit.primary;
    withOutfitTorso(ctx, skeleton, (cx, _topY, botY, _topRx, _bellyRx, botRx) => {
      const sw = dir === 'side' ? botRx + 2.0 : botRx + 3.0;
      ctx.beginPath();
      ctx.moveTo(cx - sw * 0.76, botY - 0.8);
      ctx.lineTo(cx + sw * 0.76, botY - 0.8);
      ctx.lineTo(cx + sw, botY + 4.4);
      ctx.lineTo(cx - sw, botY + 4.4);
      ctx.closePath();
      ctx.fillStyle = skirt.base;
      ctx.fill();
      // Royal-blue hem stripe
      ctx.save();
      ctx.clip();
      ctx.fillStyle = royal.base;
      ctx.fillRect(cx - sw - 2, botY + 2.8, (sw + 2) * 2, 1.4);
      ctx.restore();
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.9;
      ctx.stroke();
    });
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const royal = outfit.secondary ?? outfit.accent;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      drawCelBarrel(ctx, cx, topY, botY, topRx, bellyRx, botRx, outfit.primary, o);
      // Cheer stripes across chest
      clipOutfitTorso(ctx, skeleton, (icx, itopY, _ibotY, irx) => {
        ctx.fillStyle = outfit.accent.base;
        ctx.fillRect(icx - irx - 2, itopY + 3.6, (irx + 2) * 2, 1.5);
        ctx.fillStyle = royal.base;
        ctx.fillRect(icx - irx - 2, itopY + 5.6, (irx + 2) * 2, 1.5);
      });
      drawCelRoundedRect(ctx, cx - topRx * 0.72, topY - 0.5, topRx * 1.44, 1.7, 0.7, outfit.accent, o, 0.7);
    });
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.54, 1.95, outfit.primary, o, outfit.accent);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.54, 1.95, outfit.primary, o, outfit.accent);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.54, 1.95, outfit.primary, o, outfit.accent);
    }
  },
});

// 35. Rain poncho with boots over everyday clothes
registerOutfitRenderer('rain_poncho_boots', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const pants = outfit.legRamp ?? { base: '#3d4554', shadow: '#242933', light: '#5a6478' };
    const drawBootLeg = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: pants.shadow, shadow: pants.shadow, light: pants.base } : pants;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.94, 2.35, ramp, o, outfit.primary);
      // Glossy yellow rain boot lower half
      const bx = hx + (fx - hx) * 0.62;
      const by = hy + (fy - 1.6 - hy) * 0.62;
      drawCelCapsule(ctx, bx, by, fx, fy - 1.5, 2.45, outfit.primary, o, 0.9);
    };
    if (dir === 'side') {
      drawBootLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawBootLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawBootLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawBootLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette) {
    const o = palette.outline;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx) => {
      // Flared waterproof rain poncho silhouette
      ctx.beginPath();
      ctx.moveTo(cx - topRx * 0.72, topY - 0.5);
      ctx.lineTo(cx + topRx * 0.72, topY - 0.5);
      ctx.lineTo(cx + bellyRx + 4.2, botY - 0.6);
      ctx.quadraticCurveTo(cx, botY + 2.2, cx - bellyRx - 4.2, botY - 0.6);
      ctx.closePath();
      ctx.fillStyle = outfit.primary.base;
      ctx.fill();

      // Pale reflective safety stripe near poncho hem
      ctx.save();
      ctx.clip();
      ctx.fillStyle = outfit.accent.base;
      ctx.fillRect(cx - bellyRx - 5, botY - 2.2, (bellyRx + 5) * 2, 1.4);
      ctx.restore();

      ctx.strokeStyle = o;
      ctx.lineWidth = OUTLINE_W;
      ctx.lineJoin = 'round';
      ctx.stroke();
    });
  },
});
