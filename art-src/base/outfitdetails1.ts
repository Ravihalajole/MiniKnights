// base/outfitDetails.ts — Core Outfit Extension Architecture + Batch 1 (Outfits 1–12)

import type { OutfitDef } from './catalog';
import type { CharacterPalette, ToneRamp } from './palette';
import type { Dir } from './pose';
import {
  OUTLINE_W,
  barrelPath,
  drawCelBarrel,
  drawCelCapsule,
  drawCelEllipse,
  drawCelRoundedRect,
  roundedRectPath,
} from './shapes';
import type { Skeleton } from './skeleton';

export interface DetailedOutfitDef extends OutfitDef {
  readonly patternId: string;
  readonly secondary?: ToneRamp;
  readonly legRamp?: ToneRamp;
}

export interface OutfitRenderer {
  /** Drawn over legs/feet (pants, cargos, skirts, joggers, boots, leg cuffs). */
  readonly drawLegs?: (
    ctx: CanvasRenderingContext2D,
    skeleton: Skeleton,
    outfit: DetailedOutfitDef,
    palette: CharacterPalette,
    dir: Dir
  ) => void;
  /** Drawn for torso & arms/cuffs (jackets, sweaters, hoodies, capes, collars, pockets). */
  readonly drawTorsoAndArms: (
    ctx: CanvasRenderingContext2D,
    skeleton: Skeleton,
    outfit: DetailedOutfitDef,
    palette: CharacterPalette,
    dir: Dir
  ) => void;
}

const OUTFIT_RENDERERS = new Map<string, OutfitRenderer>();

export function registerOutfitRenderer(patternId: string, renderer: OutfitRenderer): void {
  OUTFIT_RENDERERS.set(patternId, renderer);
}

export function getOutfitRenderer(patternId: string): OutfitRenderer | undefined {
  return OUTFIT_RENDERERS.get(patternId);
}

// ============================================================================
// SHARED DETERMINISTIC OUTFIT HELPERS
// ============================================================================

export function withOutfitTorso(
  ctx: CanvasRenderingContext2D,
  skeleton: Skeleton,
  fn: (cx: number, topY: number, botY: number, topRx: number, bellyRx: number, botRx: number) => void
): void {
  const cx = skeleton.torsoCenter.x;
  const topY = skeleton.torsoTop.y;
  const botY = skeleton.torsoBottom.y;
  ctx.save();
  ctx.translate(cx, skeleton.torsoCenter.y);
  ctx.rotate(skeleton.torsoTilt);
  ctx.translate(-cx, -skeleton.torsoCenter.y);
  fn(cx, topY, botY, skeleton.torsoTopRx, skeleton.torsoBellyRx, skeleton.torsoBottomRx);
  ctx.restore();
}

export function clipOutfitTorso(
  ctx: CanvasRenderingContext2D,
  skeleton: Skeleton,
  fn: (cx: number, topY: number, botY: number, bellyRx: number) => void
): void {
  const cx = skeleton.torsoCenter.x;
  const topY = skeleton.torsoTop.y;
  const botY = skeleton.torsoBottom.y;
  ctx.save();
  ctx.translate(cx, skeleton.torsoCenter.y);
  ctx.rotate(skeleton.torsoTilt);
  ctx.translate(-cx, -skeleton.torsoCenter.y);
  barrelPath(
    ctx,
    cx,
    topY,
    botY,
    skeleton.torsoTopRx,
    skeleton.torsoBellyRx,
    skeleton.torsoBottomRx
  );
  ctx.clip();
  fn(cx, topY, botY, skeleton.torsoBellyRx);
  ctx.restore();
}

export function drawOutfitPantsLeg(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  footX: number,
  footY: number,
  legLenRatio: number,
  thickness: number,
  ramp: ToneRamp,
  outline: string,
  shoeRamp?: ToneRamp
): void {
  const endX = hipX + (footX - hipX) * legLenRatio;
  const endY = hipY + (footY - 1.6 - hipY) * legLenRatio;
  drawCelCapsule(ctx, hipX, hipY - 0.4, endX, endY, thickness, ramp, outline, 0.95);
  if (shoeRamp !== undefined) {
    drawCelEllipse(ctx, footX, footY - 1.5, thickness + 0.4, 1.55, shoeRamp, outline, 0.9);
  }
}

export function drawOutfitArmSleeve(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  hx: number,
  hy: number,
  sleeveLenRatio: number,
  thickness: number,
  ramp: ToneRamp,
  outline: string,
  cuffRamp?: ToneRamp
): void {
  const ex = sx + (hx - sx) * sleeveLenRatio;
  const ey = sy + (hy - sy) * sleeveLenRatio;
  drawCelCapsule(ctx, sx, sy, ex, ey, thickness, ramp, outline, 0.95);
  if (cuffRamp !== undefined) {
    drawCelEllipse(ctx, ex, ey, thickness + 0.15, thickness * 0.75, cuffRamp, outline, 0.8);
  }
}

// ============================================================================
// BATCH 1 CATALOG (OUTFITS 1–12)
// ============================================================================

export const OUTFITS_BATCH_1: readonly DetailedOutfitDef[] = [
  {
    id: 101,
    name: 'Oversized Tee & Cargo Pants',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'tunic',
    patternId: 'tee_cargo',
    primary: { base: '#2c303a', shadow: '#181a21', light: '#474d5e' },
    accent: { base: '#e8586a', shadow: '#bd3546', light: '#ff8a99' },
    legRamp: { base: '#6b7a58', shadow: '#4b573c', light: '#8c9e76' },
  },
  {
    id: 102,
    name: 'Cable Sweater & Mini Skirt',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'tunic',
    patternId: 'cable_skirt',
    primary: { base: '#f5ead6', shadow: '#d6c6ab', light: '#ffffff' },
    accent: { base: '#d98a9c', shadow: '#b06376', light: '#f2b1c0' },
    legRamp: { base: '#495a78', shadow: '#2f3c54', light: '#687b9e' },
  },
  {
    id: 103,
    name: 'Full Tracksuit Set',
    rarity: 'common',
    unlockLevel: 3,
    kind: 'jacket',
    patternId: 'full_tracksuit',
    primary: { base: '#3d6699', shadow: '#27456b', light: '#5d88bd' },
    accent: { base: '#ffffff', shadow: '#d6dee8', light: '#ffffff' },
    legRamp: { base: '#3d6699', shadow: '#27456b', light: '#5d88bd' },
  },
  {
    id: 104,
    name: 'Denim Jacket & Jeans',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'jacket',
    patternId: 'denim_jeans',
    primary: { base: '#4c78a8', shadow: '#33547a', light: '#6e9bc9' },
    accent: { base: '#ffffff', shadow: '#dce2e8', light: '#ffffff' },
    secondary: { base: '#d99e43', shadow: '#ad7826', light: '#f2be6b' },
    legRamp: { base: '#3e628c', shadow: '#284261', light: '#5c83b0' },
  },
  {
    id: 105,
    name: 'Varsity Jacket & Chinos',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'jacket',
    patternId: 'varsity_chinos',
    primary: { base: '#b83b46', shadow: '#8a252e', light: '#db5e69' },
    accent: { base: '#f7f2e6', shadow: '#d6cfc0', light: '#ffffff' },
    legRamp: { base: '#c9b28b', shadow: '#a18b66', light: '#e6d3b3' },
  },
  {
    id: 106,
    name: 'Pastel Cardigan & Shorts',
    rarity: 'common',
    unlockLevel: 3,
    kind: 'jacket',
    patternId: 'pastel_cardigan',
    primary: { base: '#c7b5eb', shadow: '#9f8ac9', light: '#e3d6ff' },
    accent: { base: '#ffd1e0', shadow: '#d9a3b5', light: '#ffebf2' },
    legRamp: { base: '#8fa3bf', shadow: '#687c99', light: '#b3c7e3' },
  },
  {
    id: 107,
    name: 'Cyber Techwear Vest',
    rarity: 'epic',
    unlockLevel: 11,
    kind: 'vest',
    patternId: 'cyber_techwear',
    primary: { base: '#252833', shadow: '#12141c', light: '#42475c' },
    accent: { base: '#3df5ff', shadow: '#14b8c4', light: '#b8fcff' },
    secondary: { base: '#ff6b35', shadow: '#cc4514', light: '#ff9e7a' },
    legRamp: { base: '#2e3240', shadow: '#181a24', light: '#4b5166' },
  },
  {
    id: 108,
    name: 'Sailor School Uniform',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'tunic',
    patternId: 'sailor_uniform',
    primary: { base: '#2e4770', shadow: '#1b2c4a', light: '#4a6899' },
    accent: { base: '#ffffff', shadow: '#dce2eb', light: '#ffffff' },
    secondary: { base: '#e04858', shadow: '#b32d3b', light: '#ff7d8b' },
    legRamp: { base: '#2e4770', shadow: '#1b2c4a', light: '#4a6899' },
  },
  {
    id: 109,
    name: 'Overalls & Striped Shirt',
    rarity: 'common',
    unlockLevel: 4,
    kind: 'vest',
    patternId: 'overalls_striped',
    primary: { base: '#4876a8', shadow: '#2f527a', light: '#6a99cc' },
    accent: { base: '#f7f4eb', shadow: '#d6d0c3', light: '#ffffff' },
    secondary: { base: '#e85858', shadow: '#bd3535', light: '#ff8a8a' },
    legRamp: { base: '#4876a8', shadow: '#2f527a', light: '#6a99cc' },
  },
  {
    id: 110,
    name: 'Belted Trench & Loungewear',
    rarity: 'rare',
    unlockLevel: 8,
    kind: 'robe',
    patternId: 'belted_trench',
    primary: { base: '#cfa776', shadow: '#a68051', light: '#ebd0ab' },
    accent: { base: '#7d562d', shadow: '#57391a', light: '#a17445' },
    secondary: { base: '#3d404a', shadow: '#24262e', light: '#5c6170' },
    legRamp: { base: '#3d404a', shadow: '#24262e', light: '#5c6170' },
  },
  {
    id: 111,
    name: 'Puffer Vest & Hoodie',
    rarity: 'common',
    unlockLevel: 4,
    kind: 'vest',
    patternId: 'puffer_vest_hoodie',
    primary: { base: '#e86848', shadow: '#bd4528', light: '#ff967d' },
    accent: { base: '#6e7585', shadow: '#4a505e', light: '#9299ab' },
    legRamp: { base: '#8c92a1', shadow: '#636875', light: '#b0b6c4' },
  },
  {
    id: 112,
    name: 'Bowling Shirt & Trousers',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'tunic',
    patternId: 'bowling_shirt',
    primary: { base: '#f7efd9', shadow: '#d6cbb0', light: '#ffffff' },
    accent: { base: '#3da89c', shadow: '#247d73', light: '#6cc9be' },
    secondary: { base: '#e05848', shadow: '#b33829', light: '#ff887a' },
    legRamp: { base: '#383d4a', shadow: '#20232c', light: '#575e70' },
  },
];

// ============================================================================
// BATCH 1 RENDERERS (OUTFITS 1–12)
// ============================================================================

// 1. Oversized graphic tee with baggy cargo pants
registerOutfitRenderer('tee_cargo', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const pants = outfit.legRamp ?? { base: '#6b7a58', shadow: '#4b573c', light: '#8c9e76' };
    const drawCargo = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const r = isFar ? pants.shadow : pants.base;
      const ramp: ToneRamp = { base: r, shadow: pants.shadow, light: pants.light };
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.92, 2.75, ramp, o, palette.harness);
      // Side cargo pocket flap
      const mx = hx + (fx - hx) * 0.54;
      const my = hy + (fy - hy) * 0.54;
      drawCelRoundedRect(ctx, mx - 1.6, my - 1.1, 3.2, 2.2, 0.5, ramp, o, 0.75);
    };
    if (dir === 'side') {
      drawCargo(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawCargo(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawCargo(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawCargo(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      // Oversized boxy tee extending slightly past hips
      drawCelBarrel(ctx, cx, topY - 0.3, botY + 1.4, topRx + 0.8, bellyRx + 1.4, botRx + 1.5, outfit.primary, o);
      if (dir !== 'up') {
        const gx = dir === 'side' ? cx + 2.4 : cx;
        // Bold chest graphic emblem
        drawCelEllipse(ctx, gx, topY + 6.2, 2.6, 2.6, outfit.accent, o, 0.7);
      }
    });
    // Short tee sleeves on arms
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.52, 2.15, outfit.primary, o);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.52, 2.15, outfit.primary, o);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.52, 2.15, outfit.primary, o);
    }
  },
});

// 2. Cozy cable-knit sweater with pleated mini skirt
registerOutfitRenderer('cable_skirt', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const skirt = outfit.legRamp ?? { base: '#495a78', shadow: '#2f3c54', light: '#687b9e' };
    // Pleated mini skirt flared over hips
    withOutfitTorso(ctx, skeleton, (cx, _topY, botY, _topRx, _bellyRx, botRx) => {
      const sw = dir === 'side' ? botRx + 1.8 : botRx + 2.8;
      ctx.beginPath();
      ctx.moveTo(cx - sw * 0.78, botY - 0.8);
      ctx.lineTo(cx + sw * 0.78, botY - 0.8);
      ctx.lineTo(cx + sw, botY + 4.4);
      ctx.lineTo(cx - sw, botY + 4.4);
      ctx.closePath();
      ctx.fillStyle = skirt.base;
      ctx.fill();
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.9;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Pleat crease lines
      ctx.strokeStyle = skirt.shadow;
      ctx.lineWidth = 0.7;
      for (let i = -2; i <= 2; i += 1) {
        const px = cx + i * (sw * 0.34);
        ctx.beginPath();
        ctx.moveTo(px * 0.85, botY - 0.5);
        ctx.lineTo(px, botY + 4.2);
        ctx.stroke();
      }
    });
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      drawCelBarrel(ctx, cx, topY, botY, topRx + 0.4, bellyRx + 0.8, botRx + 0.6, outfit.primary, o);
      // Cable-knit braid pattern & pink collar rib
      clipOutfitTorso(ctx, skeleton, (icx, itopY, ibotY) => {
        ctx.strokeStyle = outfit.primary.shadow;
        ctx.lineWidth = 0.75;
        for (let y = itopY + 2.4; y < ibotY - 1.0; y += 2.6) {
          ctx.beginPath();
          ctx.arc(icx - 2.4, y, 1.0, 0, Math.PI * 1.6);
          ctx.arc(icx + 2.4, y, 1.0, 0, Math.PI * 1.6);
          ctx.stroke();
        }
      });
      drawCelRoundedRect(ctx, cx - topRx * 0.75, topY - 0.5, topRx * 1.5, 1.8, 0.8, outfit.accent, o, 0.75);
    });
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.85, 2.15, outfit.primary, o, outfit.accent);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.85, 2.15, outfit.primary, o, outfit.accent);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.85, 2.15, outfit.primary, o, outfit.accent);
    }
  },
});

// 3. Full tracksuit with matching zip-up jacket and joggers
registerOutfitRenderer('full_tracksuit', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const jogger = outfit.legRamp ?? outfit.primary;
    const drawJogger = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: jogger.shadow, shadow: jogger.shadow, light: jogger.base } : jogger;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.94, 2.35, ramp, o, outfit.accent);
      // White athletic side stripe
      ctx.strokeStyle = outfit.accent.base;
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(hx + (isFar ? 1.2 : -1.2), hy + 1.0);
      ctx.lineTo(fx + (isFar ? 1.2 : -1.2), fy - 2.2);
      ctx.stroke();
    };
    if (dir === 'side') {
      drawJogger(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawJogger(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawJogger(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawJogger(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      drawCelBarrel(ctx, cx, topY, botY, topRx, bellyRx, botRx, outfit.primary, o);
      // Stand-up collar + white stripe + front zip
      drawCelRoundedRect(ctx, cx - topRx * 0.7, topY - 1.2, topRx * 1.4, 2.0, 0.8, outfit.accent, o, 0.8);
      if (dir === 'down') {
        ctx.strokeStyle = o;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(cx, topY + 0.8);
        ctx.lineTo(cx, botY);
        ctx.stroke();
      }
    });
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.86, 2.05, outfit.primary, o, outfit.accent);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.86, 2.05, outfit.primary, o, outfit.accent);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.86, 2.05, outfit.primary, o, outfit.accent);
    }
  },
});

// 4. Classic denim jacket over a plain white tee and jeans
registerOutfitRenderer('denim_jeans', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const jeans = outfit.legRamp ?? { base: '#3e628c', shadow: '#284261', light: '#5c83b0' };
    const drawJean = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: jeans.shadow, shadow: jeans.shadow, light: jeans.base } : jeans;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.95, 2.4, ramp, o, palette.harness);
      // Gold denim side stitch
      ctx.strokeStyle = outfit.secondary?.base ?? '#d99e43';
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.moveTo(hx, hy + 1.2);
      ctx.lineTo(fx, fy - 2.0);
      ctx.stroke();
    };
    if (dir === 'side') {
      drawJean(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawJean(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawJean(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawJean(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      // Plain white tee peeking down the front center
      drawCelBarrel(ctx, cx, topY, botY + 0.8, topRx, bellyRx, botRx, outfit.accent, o);
      // Open left & right denim jacket panels
      const panelW = dir === 'side' ? bellyRx * 1.4 : bellyRx * 0.62;
      drawCelRoundedRect(ctx, cx - bellyRx - 0.3, topY, panelW, botY - topY, 1.4, outfit.primary, o, 0.9);
      if (dir !== 'side') {
        drawCelRoundedRect(ctx, cx + bellyRx - panelW + 0.3, topY, panelW, botY - topY, 1.4, outfit.primary, o, 0.9);
      }
      // Denim chest pocket + brass button
      drawCelRoundedRect(ctx, cx - bellyRx + 0.8, topY + 4.0, 3.2, 2.4, 0.5, outfit.primary, o, 0.7);
    });
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.84, 2.05, outfit.primary, o);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.84, 2.05, outfit.primary, o);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.84, 2.05, outfit.primary, o);
    }
  },
});

// 5. Streetwear varsity jacket with slouchy chinos
registerOutfitRenderer('varsity_chinos', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const chino = outfit.legRamp ?? { base: '#c9b28b', shadow: '#a18b66', light: '#e6d3b3' };
    const drawChino = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: chino.shadow, shadow: chino.shadow, light: chino.base } : chino;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.94, 2.55, ramp, o, outfit.primary);
    };
    if (dir === 'side') {
      drawChino(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawChino(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawChino(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawChino(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      drawCelBarrel(ctx, cx, topY, botY, topRx + 0.3, bellyRx + 0.6, botRx + 0.4, outfit.primary, o);
      // Striped varsity rib collar & waist band
      drawCelRoundedRect(ctx, cx - topRx * 0.8, topY - 0.6, topRx * 1.6, 1.8, 0.7, outfit.accent, o, 0.75);
      drawCelRoundedRect(ctx, cx - botRx, botY - 1.6, botRx * 2, 1.8, 0.7, outfit.accent, o, 0.75);
      if (dir === 'down') {
        // Varsity letter patch on chest
        ctx.fillStyle = outfit.accent.base;
        ctx.beginPath();
        ctx.arc(cx - 2.6, topY + 4.8, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    // Cream leather varsity sleeves
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.85, 2.05, outfit.accent, o, outfit.primary);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.85, 2.05, outfit.accent, o, outfit.primary);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.85, 2.05, outfit.accent, o, outfit.primary);
    }
  },
});

// 6. Pastel cardigan layered over a camisole and shorts
registerOutfitRenderer('pastel_cardigan', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const shorts = outfit.legRamp ?? { base: '#8fa3bf', shadow: '#687c99', light: '#b3c7e3' };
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
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      // Pink camisole center
      drawCelBarrel(ctx, cx, topY, botY, topRx, bellyRx, botRx, outfit.accent, o);
      // Lavender cardigan draped over shoulders/sides
      const sideW = dir === 'side' ? bellyRx * 1.35 : bellyRx * 0.58;
      drawCelRoundedRect(ctx, cx - bellyRx - 0.3, topY, sideW, botY - topY + 0.5, 1.5, outfit.primary, o, 0.9);
      if (dir !== 'side') {
        drawCelRoundedRect(ctx, cx + bellyRx - sideW + 0.3, topY, sideW, botY - topY + 0.5, 1.5, outfit.primary, o, 0.9);
      }
    });
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.85, 2.0, outfit.primary, o);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.85, 2.0, outfit.primary, o);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.85, 2.0, outfit.primary, o);
    }
  },
});

// 7. Cyberpunk techwear vest with utility straps and cargo trousers
registerOutfitRenderer('cyber_techwear', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const pants = outfit.legRamp ?? outfit.primary;
    const strap = outfit.secondary ?? outfit.accent;
    const drawTechLeg = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: pants.shadow, shadow: pants.shadow, light: pants.base } : pants;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.94, 2.55, ramp, o, palette.harness);
      const my = hy + (fy - hy) * 0.55;
      const mx = hx + (fx - hx) * 0.55;
      drawCelRoundedRect(ctx, mx - 1.8, my - 1.2, 3.6, 2.4, 0.5, ramp, o, 0.75);
      // Orange tactical leg strap
      ctx.strokeStyle = strap.base;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(mx - 2.2, my + 1.8);
      ctx.lineTo(mx + 2.2, my + 1.8);
      ctx.stroke();
    };
    if (dir === 'side') {
      drawTechLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawTechLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawTechLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawTechLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const orange = outfit.secondary ?? outfit.accent;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      drawCelBarrel(ctx, cx, topY, botY, topRx + 0.3, bellyRx + 0.7, botRx + 0.5, outfit.primary, o);
      // Glowing cyan tech piping & orange tactical strap
      ctx.strokeStyle = outfit.accent.base;
      ctx.lineWidth = 0.85;
      ctx.strokeRect(cx - bellyRx + 1.6, topY + 2.4, (bellyRx - 1.6) * 2, 4.4);
      if (dir !== 'up') {
        ctx.strokeStyle = orange.base;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(cx - bellyRx + 1.0, topY + 1.5);
        ctx.lineTo(cx + bellyRx - 1.0, botY - 1.5);
        ctx.stroke();
      }
    });
    // Sleeves stay body-toned (sleeveless vest) with tactical wrist band
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.78, 1.9, palette.body, o, outfit.accent);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.78, 1.9, palette.body, o, outfit.accent);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.78, 1.9, palette.body, o, outfit.accent);
    }
  },
});

// 8. Sailor collar school uniform set
registerOutfitRenderer('sailor_uniform', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const skirt = outfit.legRamp ?? outfit.primary;
    withOutfitTorso(ctx, skeleton, (cx, _topY, botY, _topRx, _bellyRx, botRx) => {
      const sw = dir === 'side' ? botRx + 1.6 : botRx + 2.6;
      ctx.beginPath();
      ctx.moveTo(cx - sw * 0.75, botY - 0.6);
      ctx.lineTo(cx + sw * 0.75, botY - 0.6);
      ctx.lineTo(cx + sw, botY + 4.2);
      ctx.lineTo(cx - sw, botY + 4.2);
      ctx.closePath();
      ctx.fillStyle = skirt.base;
      ctx.fill();
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.9;
      ctx.stroke();
      if (dir !== 'side') {
        ctx.strokeStyle = skirt.shadow;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(cx - 2.6, botY);
        ctx.lineTo(cx - 3.4, botY + 4.0);
        ctx.moveTo(cx + 2.6, botY);
        ctx.lineTo(cx + 3.4, botY + 4.0);
        ctx.stroke();
      }
    });
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const bow = outfit.secondary ?? outfit.accent;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      drawCelBarrel(ctx, cx, topY, botY, topRx, bellyRx, botRx, outfit.primary, o);
      // Wide white sailor collar with navy stripe
      if (dir === 'up') {
        ctx.beginPath();
        ctx.moveTo(cx - 3.2, topY + 0.4);
        ctx.lineTo(cx + 3.2, topY + 0.4);
        ctx.lineTo(cx + topRx + 1.2, topY + 7.2);
        ctx.lineTo(cx, topY + 5.8);
        ctx.lineTo(cx - topRx - 1.2, topY + 7.2);
        ctx.closePath();
        ctx.fillStyle = outfit.accent.base;
        ctx.fill();
        ctx.strokeStyle = o;
        ctx.lineWidth = 0.85;
        ctx.stroke();
      } else {
        drawCelRoundedRect(ctx, cx - topRx * 0.85, topY - 0.2, topRx * 1.7, 2.4, 0.9, outfit.accent, o, 0.8);
        if (dir === 'down') {
          // Red sailor ribbon bow at front collar
          drawCelEllipse(ctx, cx, topY + 2.8, 2.1, 1.3, bow, o, 0.75);
        }
      }
    });
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.82, 2.0, outfit.primary, o, outfit.accent);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.82, 2.0, outfit.primary, o, outfit.accent);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.82, 2.0, outfit.primary, o, outfit.accent);
    }
  },
});

// 9. Overalls worn over a striped long-sleeve shirt
registerOutfitRenderer('overalls_striped', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const denim = outfit.legRamp ?? outfit.primary;
    const drawOverallsLeg = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: denim.shadow, shadow: denim.shadow, light: denim.base } : denim;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.94, 2.45, ramp, o, palette.harness);
      // Cuffed denim hem
      ctx.strokeStyle = denim.light;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(hx + (fx - hx) * 0.86 - 1.6, hy + (fy - hy) * 0.86);
      ctx.lineTo(hx + (fx - hx) * 0.86 + 1.6, hy + (fy - hy) * 0.86);
      ctx.stroke();
    };
    if (dir === 'side') {
      drawOverallsLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawOverallsLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawOverallsLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawOverallsLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const stripe = outfit.secondary ?? outfit.accent;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      // Striped long-sleeve shirt base
      drawCelBarrel(ctx, cx, topY, botY, topRx, bellyRx, botRx, outfit.accent, o);
      clipOutfitTorso(ctx, skeleton, (icx, itopY, ibotY, irx) => {
        ctx.fillStyle = stripe.base;
        for (let y = itopY + 1.8; y < ibotY; y += 3.2) {
          ctx.fillRect(icx - irx - 2, y, (irx + 2) * 2, 1.3);
        }
      });
      // Denim overall bib & straps
      drawCelRoundedRect(ctx, cx - bellyRx * 0.72, topY + 3.4, bellyRx * 1.44, botY - topY - 3.0, 1.2, outfit.primary, o, 0.85);
      drawCelRoundedRect(ctx, cx - bellyRx * 0.64, topY, 2.0, 4.2, 0.5, outfit.primary, o, 0.8);
      if (dir !== 'side') {
        drawCelRoundedRect(ctx, cx + bellyRx * 0.64 - 2.0, topY, 2.0, 4.2, 0.5, outfit.primary, o, 0.8);
      }
    });
    // Striped sleeves
    const drawStripedSleeve = (sx: number, sy: number, hx: number, hy: number): void => {
      drawOutfitArmSleeve(ctx, sx, sy, hx, hy, 0.86, 2.0, outfit.accent, o);
      const mx = sx + (hx - sx) * 0.45;
      const my = sy + (hy - sy) * 0.45;
      drawCelEllipse(ctx, mx, my, 1.4, 1.1, stripe, o, 0.55);
    };
    if (dir === 'side') {
      drawStripedSleeve(skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y);
    } else {
      drawStripedSleeve(skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y);
      drawStripedSleeve(skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y);
    }
  },
});

// 10. Trench coat belted over monochrome loungewear
registerOutfitRenderer('belted_trench', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const lounge = outfit.legRamp ?? { base: '#3d404a', shadow: '#24262e', light: '#5c6170' };
    const drawLoungeLeg = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: lounge.shadow, shadow: lounge.shadow, light: lounge.base } : lounge;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.94, 2.35, ramp, o, lounge);
    };
    if (dir === 'side') {
      drawLoungeLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawLoungeLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawLoungeLeg(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawLoungeLeg(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const lounge = outfit.secondary ?? { base: '#3d404a', shadow: '#24262e', light: '#5c6170' };
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      // Monochrome loungewear top underneath
      drawCelBarrel(ctx, cx, topY, botY, topRx, bellyRx, botRx, lounge, o);
      // Trench coat panels extending down into a coat skirt
      ctx.beginPath();
      ctx.moveTo(cx - topRx - 0.6, topY + 0.5);
      ctx.lineTo(cx + topRx + 0.6, topY + 0.5);
      ctx.lineTo(cx + botRx + 2.4, botY + 3.4);
      ctx.lineTo(cx - botRx - 2.4, botY + 3.4);
      ctx.closePath();
      ctx.fillStyle = outfit.primary.base;
      ctx.fill();
      ctx.strokeStyle = o;
      ctx.lineWidth = OUTLINE_W;
      ctx.stroke();

      // Belted waist cinch + buckle
      drawCelRoundedRect(ctx, cx - bellyRx - 1.4, botY - 2.6, (bellyRx + 1.4) * 2, 2.0, 0.8, outfit.accent, o, 0.85);
      if (dir !== 'up') {
        drawCelRoundedRect(ctx, cx - 1.1, botY - 2.9, 2.2, 2.6, 0.5, palette.metal, o, 0.7);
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

// 11. Puffer vest layered over a hoodie and sweatpants
registerOutfitRenderer('puffer_vest_hoodie', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const sweats = outfit.legRamp ?? { base: '#8c92a1', shadow: '#636875', light: '#b0b6c4' };
    const drawSweat = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: sweats.shadow, shadow: sweats.shadow, light: sweats.base } : sweats;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.94, 2.5, ramp, o, outfit.accent);
    };
    if (dir === 'side') {
      drawSweat(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawSweat(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawSweat(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawSweat(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      // Quilted puffer vest
      drawCelBarrel(ctx, cx, topY + 0.6, botY, topRx + 0.8, bellyRx + 1.5, botRx + 1.1, outfit.primary, o);
      // Puffer horizontal baffle seams
      ctx.strokeStyle = outfit.primary.shadow;
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(cx - bellyRx - 0.8, topY + 5.2);
      ctx.lineTo(cx + bellyRx + 0.8, topY + 5.2);
      ctx.moveTo(cx - bellyRx - 1.1, topY + 9.6);
      ctx.lineTo(cx + bellyRx + 1.1, topY + 9.6);
      ctx.stroke();
      // Hoodie collar rim
      drawCelRoundedRect(ctx, cx - topRx * 0.72, topY - 0.6, topRx * 1.44, 1.8, 0.8, outfit.accent, o, 0.75);
    });
    // Hoodie sleeves
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.86, 2.0, outfit.accent, o);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.86, 2.0, outfit.accent, o);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.86, 2.0, outfit.accent, o);
    }
  },
});

// 12. Retro bowling shirt with relaxed pleated trousers
registerOutfitRenderer('bowling_shirt', {
  drawLegs(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const trousers = outfit.legRamp ?? { base: '#383d4a', shadow: '#20232c', light: '#575e70' };
    const drawTrouser = (hx: number, hy: number, fx: number, fy: number, isFar: boolean): void => {
      const ramp: ToneRamp = isFar ? { base: trousers.shadow, shadow: trousers.shadow, light: trousers.base } : trousers;
      drawOutfitPantsLeg(ctx, hx, hy, fx, fy, 0.95, 2.5, ramp, o, palette.harness);
      // Crisp trouser front pleat crease
      ctx.strokeStyle = trousers.light;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(hx, hy + 1.5);
      ctx.lineTo(fx, fy - 2.2);
      ctx.stroke();
    };
    if (dir === 'side') {
      drawTrouser(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, true);
      drawTrouser(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
    } else {
      drawTrouser(skeleton.leftHip.x, skeleton.leftHip.y, skeleton.leftFoot.x, skeleton.leftFoot.y, false);
      drawTrouser(skeleton.rightHip.x, skeleton.rightHip.y, skeleton.rightFoot.x, skeleton.rightFoot.y, false);
    }
  },
  drawTorsoAndArms(ctx, skeleton, outfit, palette, dir) {
    const o = palette.outline;
    const coral = outfit.secondary ?? outfit.accent;
    withOutfitTorso(ctx, skeleton, (cx, topY, botY, topRx, bellyRx, botRx) => {
      drawCelBarrel(ctx, cx, topY, botY, topRx + 0.4, bellyRx + 0.8, botRx + 0.6, outfit.primary, o);
      // Retro bowling shirt vertical contrast panels
      clipOutfitTorso(ctx, skeleton, (icx, itopY, ibotY) => {
        ctx.fillStyle = outfit.accent.base;
        ctx.fillRect(icx - 5.2, itopY, 1.8, ibotY - itopY);
        ctx.fillRect(icx + 3.4, itopY, 1.8, ibotY - itopY);
        // Bowling pin / diamond motif
        if (dir !== 'up') {
          ctx.fillStyle = coral.base;
          ctx.beginPath();
          ctx.arc(icx + (dir === 'side' ? 2.2 : 0), itopY + 6.5, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      // Camp collar
      drawCelRoundedRect(ctx, cx - topRx * 0.78, topY - 0.5, topRx * 1.56, 1.9, 0.8, outfit.accent, o, 0.75);
    });
    if (dir === 'side') {
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.56, 2.1, outfit.primary, o, outfit.accent);
    } else {
      drawOutfitArmSleeve(ctx, skeleton.leftShoulder.x, skeleton.leftShoulder.y, skeleton.leftHand.x, skeleton.leftHand.y, 0.56, 2.1, outfit.primary, o, outfit.accent);
      drawOutfitArmSleeve(ctx, skeleton.rightShoulder.x, skeleton.rightShoulder.y, skeleton.rightHand.x, skeleton.rightHand.y, 0.56, 2.1, outfit.primary, o, outfit.accent);
    }
  },
});
