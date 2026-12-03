// base/layers.ts

import {
  getAccessory,
  getBack,
  getFace,
  getHeadwear,
  getOutfit,
  getSkin,
  getTrail,
  type Look,
} from '@shared';
import type { CharacterPalette, ToneRamp } from './palette';
import type { Dir } from './pose';
import {
  OUTLINE_W,
  drawCelBarrel,
  drawCelCapsule,
  drawCelEgg,
  drawCelEllipse,
  drawCelRoundedRect,
  roundedRectPath,
} from './shapes';
import type { Skeleton } from './skeleton';
import { asDetailedSkin, getSkinRenderer } from './skinDetails';
import { asDetailedFace, getFaceRenderer } from './faceDetails';
import { asDetailedHair, getHairRenderer } from './hairDetails';
import { asDetailedBack, getBackRenderer } from './backDetails';
import { asDetailedAccessory, getAccessoryRenderer } from './accessoryDetails';
import { asDetailedOutfit, getOutfitRenderer } from './outfitDetails';
import './skinDetailsBatch1';
import './skinDetailsBatch2';
import './skinDetailsBatch3';
import './skinDetailsBatch4';
import './faceDetailsBatch1';
import './faceDetailsBatch2';
import './faceDetailsBatch3';
import './faceDetailsBatch4';
import './hairDetailsBatch1';
import './hairDetailsBatch2';
import './hairDetailsBatch3';
import './hairDetailsBatch4';
import './backDetailsBatch1';
import './backDetailsBatch2';
import './backDetailsBatch3';
import './backDetailsBatch4';
import './accessoryDetailsBatch1';
import './accessoryDetailsBatch2';
import './accessoryDetailsBatch3';
import './outfitDetailsBatch1';
import './outfitDetailsBatch2';
import './outfitDetailsBatch3';

export type LayerFn = (
  ctx: CanvasRenderingContext2D,
  skeleton: Skeleton,
  palette: CharacterPalette,
  look: Look,
  dir: Dir
) => void;

export function drawShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number
): void {
  const s = Math.max(0.4, scale);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, 8.8 * s, 2.5 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(34, 29, 38, 0.24)';
  ctx.fill();
  ctx.restore();
}

// 1. Ground shadow
export const layerGroundShadow: LayerFn = (ctx, skeleton, palette) => {
  const s = Math.max(0.4, skeleton.shadowScale);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(skeleton.shadowX, skeleton.groundY + 0.3, 8.8 * s, 2.5 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = palette.groundShadow;
  ctx.fill();
  ctx.restore();
};

// 2. Hair that falls behind the head and torso.
export const layerHairBack: LayerFn = (ctx, skeleton, palette, look, dir) => {
  const hair = getHeadwear(look.headwear);
  const renderer = getHairRenderer(hair.patternId);
  if (renderer?.drawBack === undefined) return;
  renderer.drawBack(ctx, skeleton, asDetailedHair(hair)!, palette, dir);
};

// 3. Back accessory (backpack, cape, wings, quiver, banner)
export const layerBackAccessory: LayerFn = (ctx, skeleton, palette, look, dir) => {
  const back = getBack(look.back);
  const renderer = getBackRenderer(back.patternId);
  if (renderer !== undefined) {
    renderer(ctx, skeleton, asDetailedBack(back)!, palette, dir);
    return;
  }
  // The default look wears nothing on the back.
  if (back.kind === 'none') return;
  const { x: ax, y: ay } = skeleton.backAnchor;
  const o = palette.outline;

  ctx.save();
  if (back.kind === 'backpack') {
    if (dir === 'side') {
      // Rounded boxy backpack behind torso
      drawCelRoundedRect(ctx, ax - 3.0, ay - 5.4, 6.2, 10.6, 2.2, back.primary, o);
      // Top flap seam & side pocket
      drawCelRoundedRect(ctx, ax - 3.3, ay - 4.8, 5.4, 3.2, 1.4, back.accent, o, 0.9);
      drawCelRoundedRect(ctx, ax - 3.6, ay + 0.6, 3.4, 3.4, 1.1, back.accent, o, 0.9);
    } else if (dir === 'up') {
      drawCelRoundedRect(ctx, ax - 5.6, ay - 5.2, 11.2, 10.6, 2.6, back.primary, o);
      drawCelRoundedRect(ctx, ax - 5.0, ay - 4.6, 10.0, 3.6, 1.6, back.accent, o, 0.95);
      drawCelRoundedRect(ctx, ax - 3.8, ay + 0.6, 7.6, 3.6, 1.2, back.accent, o, 0.9);
      // Center buckle
      drawCelRoundedRect(ctx, ax - 1.1, ay - 1.6, 2.2, 1.8, 0.5, palette.metal, o, 0.8);
    } else {
      // Front view: backpack peeks out cleanly on both sides of the torso
      drawCelRoundedRect(ctx, ax - 8.2, ay - 4.8, 16.4, 9.8, 2.6, back.primary, o);
    }
  } else if (back.kind === 'cape') {
    const sway = skeleton.state === 'dash' ? -3.4 : skeleton.state === 'walk' ? -1.4 : 0;
    ctx.beginPath();
    if (dir === 'side') {
      ctx.moveTo(ax + 2.2, ay - 5.4);
      ctx.quadraticCurveTo(ax - 5.5 + sway, ay + 1.0, ax - 5.0 + sway, ay + 9.2);
      ctx.quadraticCurveTo(ax - 1.0 + sway * 0.5, ay + 10.2, ax + 1.8, ay + 7.8);
      ctx.closePath();
    } else {
      const wTop = 6.2;
      const wBot = 9.4;
      ctx.moveTo(ax - wTop, ay - 5.0);
      ctx.lineTo(ax + wTop, ay - 5.0);
      ctx.quadraticCurveTo(ax + wBot + 1.0, ay + 3.0, ax + wBot, ay + 9.6);
      ctx.quadraticCurveTo(ax, ay + 11.0, ax - wBot, ay + 9.6);
      ctx.quadraticCurveTo(ax - wBot - 1.0, ay + 3.0, ax - wTop, ay - 5.0);
      ctx.closePath();
    }
    ctx.fillStyle = back.primary.base;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = back.primary.shadow;
    ctx.fillRect(ax - 12, ay + 4.5, 24, 8);
    ctx.fillStyle = back.accent.base;
    ctx.fillRect(ax - 12, ay + 8.0, 24, 1.8);
    ctx.restore();
    ctx.strokeStyle = o;
    ctx.lineWidth = OUTLINE_W;
    ctx.lineJoin = 'round';
    ctx.stroke();
  } else if (back.kind === 'wings') {
    const flap = skeleton.state === 'walk' ? (skeleton.frame % 2 === 0 ? -0.1 : 0.1) : 0;
    if (dir === 'side') {
      ctx.save();
      ctx.translate(ax + 1.4, ay - 2.0);
      ctx.rotate(-0.25 + flap);
      drawCelEllipse(ctx, -4.6, -1.6, 5.2, 2.5, back.primary, o, 1.0, -0.35);
      drawCelEllipse(ctx, -3.6, 1.0, 4.0, 2.0, back.accent, o, 0.95, -0.15);
      ctx.restore();
    } else {
      for (let side = -1; side <= 1; side += 2) {
        ctx.save();
        ctx.translate(ax + side * 4.5, ay - 2.2);
        ctx.rotate(side * (0.3 + flap));
        drawCelEllipse(ctx, side * 4.8, -1.6, 5.0, 2.4, back.primary, o, 1.0, side * -0.25);
        drawCelEllipse(ctx, side * 3.8, 1.0, 3.8, 1.9, back.accent, o, 0.95, side * -0.1);
        ctx.restore();
      }
    }
  } else if (back.kind === 'quiver') {
    const qx = dir === 'side' ? ax - 0.8 : ax + 2.8;
    ctx.save();
    ctx.translate(qx, ay - 1.0);
    ctx.rotate(dir === 'side' ? -0.32 : 0.34);
    drawCelRoundedRect(ctx, -2.2, -5.2, 4.4, 10.6, 1.5, back.primary, o);
    // Arrow fletchings sticking out the top
    drawCelEllipse(ctx, -1.0, -6.5, 1.1, 1.7, back.accent, o, 0.85, -0.15);
    drawCelEllipse(ctx, 1.0, -6.7, 1.1, 1.7, back.accent, o, 0.85, 0.15);
    ctx.restore();
  } else if (back.kind === 'banner') {
    const bx = dir === 'side' ? ax - 1.2 : ax + 4.4;
    // Pole
    drawCelCapsule(ctx, bx, ay + 4.5, bx, ay - 14.0, 0.8, palette.wood, o, 0.85);
    // Pennant cloth
    const px = dir === 'side' ? bx - 7.6 : bx - 0.4;
    const pw = 7.4;
    drawCelRoundedRect(ctx, px, ay - 13.6, pw, 8.6, 1.2, back.primary, o, 0.95);
    drawCelEllipse(ctx, px + pw * 0.5, ay - 9.3, 1.7, 1.7, back.accent, o, 0.8);
  }
  ctx.restore();
};

function drawSingleLeg(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  footX: number,
  footY: number,
  ramp: ToneRamp,
  outline: string,
  dir: Dir
): void {
  const footRy = 1.65;
  const footRx = dir === 'side' ? 3.2 : 2.75;
  const ankleY = footY - footRy * 0.8;
  // Short thick rounded leg capsule (thickness ~5 => radius 2.4)
  drawCelCapsule(ctx, hipX, hipY - 0.5, footX, ankleY, 2.35, ramp, outline);
  // Small oval foot whose bottom touches footY (44 when planted)
  const footCenterX = dir === 'side' ? footX + 0.9 : footX;
  drawCelEllipse(ctx, footCenterX, footY - footRy, footRx, footRy, ramp, outline);
}

// 2b. Detailed skin back overlay (tails, mini wings, hood drapes)
export const layerSkinBack: LayerFn = (ctx, skeleton, palette, look, dir) => {
  const skin = asDetailedSkin(getSkin(look.skin));
  if (skin === null) return;
  getSkinRenderer(skin.patternId)?.drawBackOverlay?.(ctx, skeleton, skin, palette, dir);
};

// 3. Legs & feet
export const layerLegsFeet: LayerFn = (ctx, skeleton, palette, look, dir) => {
  const o = palette.outline;
  if (dir === 'side') {
    // Far leg slightly darker for clear silhouette separation
    const farRamp: ToneRamp = {
      base: palette.body.shadow,
      shadow: palette.body.shadow,
      light: palette.body.base,
    };
    drawSingleLeg(
      ctx,
      skeleton.rightHip.x,
      skeleton.rightHip.y,
      skeleton.rightFoot.x,
      skeleton.rightFoot.y,
      farRamp,
      o,
      dir
    );
    drawSingleLeg(
      ctx,
      skeleton.leftHip.x,
      skeleton.leftHip.y,
      skeleton.leftFoot.x,
      skeleton.leftFoot.y,
      palette.body,
      o,
      dir
    );
  } else {
    drawSingleLeg(
      ctx,
      skeleton.leftHip.x,
      skeleton.leftHip.y,
      skeleton.leftFoot.x,
      skeleton.leftFoot.y,
      palette.body,
      o,
      dir
    );
    drawSingleLeg(
      ctx,
      skeleton.rightHip.x,
      skeleton.rightHip.y,
      skeleton.rightFoot.x,
      skeleton.rightFoot.y,
      palette.body,
      o,
      dir
    );
  }

  // Detailed outfits paint trousers, skirts and boots over the bare legs.
  const outfit = getOutfit(look.outfit);
  const renderer = getOutfitRenderer(outfit.patternId);
  renderer?.drawLegs?.(ctx, skeleton, asDetailedOutfit(outfit)!, palette, dir);
};

// 4. Torso & outfit
export const layerTorsoOutfit: LayerFn = (ctx, skeleton, palette, look, dir) => {
  const outfit = getOutfit(look.outfit);
  // Detailed outfits own the torso pass (see layerOutfitDetails).
  if (getOutfitRenderer(outfit.patternId) !== undefined) return;
  const o = palette.outline;
  const cx = skeleton.torsoCenter.x;
  const topY = skeleton.torsoTop.y;
  const botY = skeleton.torsoBottom.y;
  const topRx = skeleton.torsoTopRx;
  const bellyRx = skeleton.torsoBellyRx;
  const botRx = skeleton.torsoBottomRx;

  ctx.save();
  ctx.translate(cx, skeleton.torsoCenter.y);
  ctx.rotate(skeleton.torsoTilt);
  ctx.translate(-cx, -skeleton.torsoCenter.y);

  const torsoRamp = outfit.kind === 'mannequin' ? palette.body : outfit.primary;
  drawCelBarrel(ctx, cx, topY, botY, topRx, bellyRx, botRx, torsoRamp, o);

  if (outfit.kind === 'tunic') {
    // Belt + buckle + lower tunic trim
    drawCelRoundedRect(ctx, cx - bellyRx + 0.3, botY - 4.4, (bellyRx - 0.3) * 2, 2.3, 0.8, outfit.accent, o, 0.9);
    if (dir === 'down') {
      drawCelRoundedRect(ctx, cx - 1.4, botY - 4.7, 2.8, 2.9, 0.6, palette.metal, o, 0.85);
    }
  } else if (outfit.kind === 'jacket') {
    // Collar + vertical zip seam
    drawCelRoundedRect(ctx, cx - topRx + 0.8, topY - 0.6, (topRx - 0.8) * 2, 2.6, 1.0, outfit.accent, o, 0.9);
    if (dir === 'down') {
      ctx.beginPath();
      ctx.moveTo(cx, topY + 2.0);
      ctx.lineTo(cx, botY - 0.6);
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.95;
      ctx.stroke();
    }
  } else if (outfit.kind === 'robe') {
    // Sash + draped hem
    drawCelRoundedRect(ctx, cx - botRx - 0.4, botY - 3.6, (botRx + 0.4) * 2, 4.4, 1.6, outfit.primary, o, 1.0);
    drawCelRoundedRect(ctx, cx - bellyRx + 0.2, botY - 5.2, (bellyRx - 0.2) * 2, 2.2, 0.8, outfit.accent, o, 0.9);
  } else if (outfit.kind === 'vest') {
    // Chest plate + shoulder trim
    drawCelRoundedRect(ctx, cx - topRx + 0.6, topY + 1.4, (topRx - 0.6) * 2, 6.2, 1.8, outfit.accent, o, 0.9);
  } else if (outfit.kind === 'poncho') {
    // Layered triangular poncho drape
    ctx.beginPath();
    ctx.moveTo(cx - topRx - 1.2, topY + 1.0);
    ctx.lineTo(cx + topRx + 1.2, topY + 1.0);
    ctx.lineTo(cx + bellyRx + 1.8, botY - 2.6);
    ctx.lineTo(cx, botY + 1.6);
    ctx.lineTo(cx - bellyRx - 1.8, botY - 2.6);
    ctx.closePath();
    ctx.fillStyle = outfit.primary.base;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = outfit.accent.base;
    ctx.fillRect(cx - 12, botY - 4.0, 24, 1.7);
    ctx.restore();
    ctx.strokeStyle = o;
    ctx.lineWidth = OUTLINE_W;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  ctx.restore();

  // Detailed skins paint over the base barrel, still clipped to the torso.
  const skin = asDetailedSkin(getSkin(look.skin));
  if (skin !== null) {
    getSkinRenderer(skin.patternId)?.drawTorso?.(ctx, skeleton, skin, palette, dir);
  }
};

// 5. Utility harness (shoulder straps + waist band) worn only with a backpack.
export const layerHarness: LayerFn = (ctx, skeleton, palette, look, dir) => {
  // A bare back or a cape/wings outfit has no pack to strap down.
  if (getBack(look.back).kind !== 'backpack') return;
  const o = palette.outline;
  const cx = skeleton.torsoCenter.x;
  const topY = skeleton.torsoTop.y;
  const botY = skeleton.torsoBottom.y;
  const bellyRx = skeleton.torsoBellyRx;

  ctx.save();
  ctx.translate(cx, skeleton.torsoCenter.y);
  ctx.rotate(skeleton.torsoTilt);
  ctx.translate(-cx, -skeleton.torsoCenter.y);

  if (dir === 'side') {
    // Single visible shoulder strap sweeping from shoulder to back
    drawCelRoundedRect(ctx, cx - 3.6, topY + 0.6, 2.2, 11.4, 0.9, palette.harness, o, 0.85);
    drawCelRoundedRect(ctx, cx - bellyRx + 0.4, botY - 4.0, (bellyRx - 0.4) * 2, 1.8, 0.7, palette.harness, o, 0.85);
  } else {
    // Two thin vertical shoulder straps
    drawCelRoundedRect(ctx, cx - 4.8, topY + 0.5, 2.1, 11.6, 0.9, palette.harness, o, 0.85);
    drawCelRoundedRect(ctx, cx + 2.7, topY + 0.5, 2.1, 11.6, 0.9, palette.harness, o, 0.85);
    // Horizontal chest cross-strap
    drawCelRoundedRect(ctx, cx - 4.6, topY + 5.8, 9.2, 1.7, 0.7, palette.harness, o, 0.85);
  }
  ctx.restore();
};

function drawSingleArm(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  hx: number,
  hy: number,
  ramp: ToneRamp,
  outline: string
): void {
  // Short stubby arm capsule (thickness ~4 => radius 1.95) + rounded mitten hand
  drawCelCapsule(ctx, sx, sy, hx, hy, 1.9, ramp, outline);
  drawCelEllipse(ctx, hx, hy, 2.35, 2.15, ramp, outline, 1.05);
}

function drawSingleHand(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  ramp: ToneRamp,
  outline: string
): void {
  drawCelEllipse(ctx, hx, hy, 2.35, 2.15, ramp, outline, 1.05);
}

// 5b. Detailed skin torso overlay (zippers, collars, cuffs, buttons)
export const layerSkinTorsoOverlay: LayerFn = (ctx, skeleton, palette, look, dir) => {
  const skin = asDetailedSkin(getSkin(look.skin));
  if (skin === null) return;
  getSkinRenderer(skin.patternId)?.drawTorsoOverlay?.(ctx, skeleton, skin, palette, dir);
};

// 6. Arms & mitten hands
export const layerArmsHands: LayerFn = (ctx, skeleton, palette, _look, dir) => {
  const o = palette.outline;
  if (dir === 'side') {
    // Only near arm in front of torso (far arm is tucked/implied)
    drawSingleArm(
      ctx,
      skeleton.rightShoulder.x,
      skeleton.rightShoulder.y,
      skeleton.rightHand.x,
      skeleton.rightHand.y,
      palette.body,
      o
    );
  } else {
    drawSingleArm(
      ctx,
      skeleton.leftShoulder.x,
      skeleton.leftShoulder.y,
      skeleton.leftHand.x,
      skeleton.leftHand.y,
      palette.body,
      o
    );
    drawSingleArm(
      ctx,
      skeleton.rightShoulder.x,
      skeleton.rightShoulder.y,
      skeleton.rightHand.x,
      skeleton.rightHand.y,
      palette.body,
      o
    );
  }
};

// 6b. Detailed outfit torso and sleeves, drawn over the bare arms.
export const layerOutfitDetails: LayerFn = (ctx, skeleton, palette, look, dir) => {
  const outfit = getOutfit(look.outfit);
  const renderer = getOutfitRenderer(outfit.patternId);
  if (renderer === undefined) return;
  renderer.drawTorsoAndArms(ctx, skeleton, asDetailedOutfit(outfit)!, palette, dir);
};

// 6c. Keep the mitten hands on top of long sleeves and jacket torsos.
export const layerHands: LayerFn = (ctx, skeleton, palette, look, dir) => {
  const outfit = getOutfit(look.outfit);
  if (getOutfitRenderer(outfit.patternId) === undefined) return;
  const o = palette.outline;
  if (dir === 'side') {
    drawSingleHand(ctx, skeleton.rightHand.x, skeleton.rightHand.y, palette.body, o);
  } else {
    drawSingleHand(ctx, skeleton.leftHand.x, skeleton.leftHand.y, palette.body, o);
    drawSingleHand(ctx, skeleton.rightHand.x, skeleton.rightHand.y, palette.body, o);
  }
};

// 7. Accessory parts drawn behind the torso (scarf tails, cape-like backs).
export const layerAccessoryBack: LayerFn = (ctx, skeleton, palette, look, dir) => {
  const acc = getAccessory(look.accessory);
  const renderer = getAccessoryRenderer(acc.patternId);
  if (renderer?.drawBack === undefined) return;
  renderer.drawBack(ctx, skeleton, asDetailedAccessory(acc)!, palette, dir);
};

// 14. Accessory parts drawn over the face and torso (glasses, scarves, halos).
export const layerAccessoryFront: LayerFn = (ctx, skeleton, palette, look, dir) => {
  const acc = getAccessory(look.accessory);
  const renderer = getAccessoryRenderer(acc.patternId);
  if (renderer === undefined) return;
  renderer.drawFront(ctx, skeleton, asDetailedAccessory(acc)!, palette, dir);
};

// 8. Head (oversized rounded egg-shaped head)
export const layerHead: LayerFn = (ctx, skeleton, palette, look, dir) => {
  const { x: hx, y: hy } = skeleton.headCenter;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(skeleton.headTilt);
  drawCelEgg(ctx, 0, 0, skeleton.headRx, skeleton.headRy, palette.body, palette.outline);
  ctx.restore();

  const skin = asDetailedSkin(getSkin(look.skin));
  if (skin !== null) {
    getSkinRenderer(skin.patternId)?.drawHead?.(ctx, skeleton, skin, palette, dir);
  }
};

// 8b. Detailed skin head overlay (hoods, ears, antennae, stems, collars)
export const layerSkinHeadOverlay: LayerFn = (ctx, skeleton, palette, look, dir) => {
  const skin = asDetailedSkin(getSkin(look.skin));
  if (skin === null) return;
  getSkinRenderer(skin.patternId)?.drawHeadOverlay?.(ctx, skeleton, skin, palette, dir);
};

// 9. Face (eyes / mouth / blush / visor variants; hidden in 'up' view)
export const layerFace: LayerFn = (ctx, skeleton, palette, look, dir) => {
  if (dir === 'up') {
    return;
  }
  const face = getFace(look.face);
  const detailed = asDetailedFace(face);
  if (detailed !== null) {
    const renderer = getFaceRenderer(detailed.patternId);
    if (renderer !== undefined) {
      renderer(ctx, skeleton, detailed, palette, dir);
      return;
    }
  }
  if (face.kind === 'blank') {
    return;
  }

  const { x: hx, y: hy } = skeleton.headCenter;
  const o = palette.outline;
  const isSide = dir === 'side';
  const offsetX = isSide ? 4.4 : 0;

  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(skeleton.headTilt);
  ctx.translate(offsetX, 1.2);

  if (face.kind === 'dots') {
    ctx.fillStyle = o;
    if (isSide) {
      ctx.beginPath();
      ctx.ellipse(0.8, -0.8, 1.15, 1.65, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(-3.6, -0.8, 1.25, 1.7, 0, 0, Math.PI * 2);
      ctx.ellipse(3.6, -0.8, 1.25, 1.7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Small smile
    ctx.beginPath();
    ctx.arc(isSide ? 1.4 : 0, 1.6, 1.8, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.0;
    ctx.lineCap = 'round';
    ctx.stroke();
  } else if (face.kind === 'happy') {
    // Rosy blush
    ctx.fillStyle = face.accent;
    if (isSide) {
      ctx.beginPath();
      ctx.ellipse(-0.8, 1.6, 1.8, 1.0, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(-5.4, 1.4, 1.9, 1.05, 0, 0, Math.PI * 2);
      ctx.ellipse(5.4, 1.4, 1.9, 1.05, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Curved happy eyes
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.15;
    ctx.lineCap = 'round';
    if (isSide) {
      ctx.beginPath();
      ctx.arc(0.8, -0.3, 1.6, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(-3.6, -0.3, 1.7, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(3.6, -0.3, 1.7, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
    // Smile
    ctx.beginPath();
    ctx.arc(isSide ? 1.4 : 0, 1.4, 2.0, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (face.kind === 'fierce') {
    ctx.fillStyle = o;
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.15;
    ctx.lineCap = 'round';
    if (isSide) {
      ctx.beginPath();
      ctx.ellipse(0.8, -0.4, 1.2, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-1.2, -2.8);
      ctx.lineTo(2.4, -1.6);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(-3.6, -0.4, 1.25, 1.5, 0, 0, Math.PI * 2);
      ctx.ellipse(3.6, -0.4, 1.25, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-5.6, -2.6);
      ctx.lineTo(-1.8, -1.5);
      ctx.moveTo(5.6, -2.6);
      ctx.lineTo(1.8, -1.5);
      ctx.stroke();
    }
    // Determined flat mouth
    ctx.beginPath();
    ctx.moveTo(isSide ? -0.4 : -1.8, 2.6);
    ctx.lineTo(isSide ? 2.4 : 1.8, 2.6);
    ctx.stroke();
  } else if (face.kind === 'visor') {
    const vw = isSide ? 8.2 : 14.4;
    const vx = isSide ? -2.2 : -7.2;
    roundedRectPath(ctx, vx, -2.6, vw, 4.2, 1.9);
    ctx.fillStyle = '#2d3440';
    ctx.fill();
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.0;
    ctx.stroke();
    // Glowing matte visor stripe
    roundedRectPath(ctx, vx + 1.1, -1.5, vw - 2.2, 1.9, 0.9);
    ctx.fillStyle = face.accent;
    ctx.fill();
  } else if (face.kind === 'wink') {
    ctx.fillStyle = face.accent;
    if (!isSide) {
      ctx.beginPath();
      ctx.ellipse(-5.3, 1.5, 1.7, 0.95, 0, 0, Math.PI * 2);
      ctx.ellipse(5.3, 1.5, 1.7, 0.95, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = o;
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.15;
    ctx.lineCap = 'round';
    if (isSide) {
      ctx.beginPath();
      ctx.moveTo(-0.4, -0.8);
      ctx.lineTo(2.0, -0.2);
      ctx.lineTo(-0.4, 0.5);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(-3.6, -0.8, 1.25, 1.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(2.0, -1.2);
      ctx.lineTo(4.8, -0.5);
      ctx.lineTo(2.0, 0.3);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(isSide ? 1.2 : 0.2, 1.5, 1.9, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  ctx.restore();
};

// 10. Headwear (cap, beanie, helm, crown, horns)
export const layerHeadwear: LayerFn = (ctx, skeleton, palette, look, dir) => {
  const hw = getHeadwear(look.headwear);
  const renderer = getHairRenderer(hw.patternId);
  if (renderer !== undefined) {
    renderer.drawFront(ctx, skeleton, asDetailedHair(hw)!, palette, dir);
    return;
  }
  if (hw.kind === 'none') {
    return;
  }
  const { x: hx, y: hy } = skeleton.headCenter;
  const rx = skeleton.headRx;
  const ry = skeleton.headRy;
  const o = palette.outline;

  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(skeleton.headTilt);

  if (hw.kind === 'cap') {
    // Dome covering upper egg
    drawCelEllipse(ctx, 0, -ry * 0.56, rx * 0.96, ry * 0.54, hw.primary, o);
    // Visor brim
    if (dir === 'side') {
      drawCelRoundedRect(ctx, 2.0, -ry * 0.38, 9.6, 2.5, 1.2, hw.accent, o, 0.95);
    } else if (dir === 'down') {
      drawCelEllipse(ctx, 0, -ry * 0.24, rx * 0.92, 2.1, hw.accent, o, 0.95);
    } else {
      drawCelRoundedRect(ctx, -3.2, -ry * 0.34, 6.4, 2.0, 0.8, hw.accent, o, 0.9);
    }
  } else if (hw.kind === 'beanie') {
    drawCelEllipse(ctx, 0, -ry * 0.62, rx * 0.96, ry * 0.58, hw.primary, o);
    drawCelRoundedRect(ctx, -rx * 0.98, -ry * 0.44, rx * 1.96, 3.2, 1.4, hw.accent, o, 0.95);
    drawCelEllipse(ctx, 0, -ry * 1.15, 2.5, 2.3, hw.accent, o, 0.95);
  } else if (hw.kind === 'helm') {
    drawCelEllipse(ctx, 0, -ry * 0.5, rx * 1.05, ry * 0.66, hw.primary, o);
    // Crest fin
    drawCelRoundedRect(ctx, -1.6, -ry * 1.26, 3.2, 4.4, 1.2, hw.accent, o, 0.9);
    // Rim band
    drawCelRoundedRect(ctx, -rx * 1.02, -ry * 0.26, rx * 2.04, 2.4, 1.0, hw.primary, o, 0.9);
  } else if (hw.kind === 'crown') {
    ctx.beginPath();
    ctx.moveTo(-6.2, -ry * 0.78);
    ctx.lineTo(-7.0, -ry * 1.32);
    ctx.lineTo(-2.6, -ry * 1.02);
    ctx.lineTo(0, -ry * 1.42);
    ctx.lineTo(2.6, -ry * 1.02);
    ctx.lineTo(7.0, -ry * 1.32);
    ctx.lineTo(6.2, -ry * 0.78);
    ctx.closePath();
    ctx.fillStyle = hw.primary.base;
    ctx.fill();
    ctx.strokeStyle = o;
    ctx.lineWidth = OUTLINE_W;
    ctx.lineJoin = 'round';
    ctx.stroke();
    drawCelEllipse(ctx, 0, -ry * 0.96, 1.3, 1.3, hw.accent, o, 0.75);
  } else if (hw.kind === 'horns') {
    if (dir === 'side') {
      ctx.beginPath();
      ctx.moveTo(-1.2, -ry * 0.76);
      ctx.quadraticCurveTo(-5.5, -ry * 1.42, 1.6, -ry * 1.46);
      ctx.quadraticCurveTo(-1.2, -ry * 1.14, 1.8, -ry * 0.8);
      ctx.closePath();
      ctx.fillStyle = hw.primary.base;
      ctx.fill();
      ctx.strokeStyle = o;
      ctx.lineWidth = 1.0;
      ctx.stroke();
    } else {
      for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.moveTo(side * 5.2, -ry * 0.72);
        ctx.quadraticCurveTo(side * 10.6, -ry * 1.28, side * 7.8, -ry * 1.44);
        ctx.quadraticCurveTo(side * 8.2, -ry * 1.06, side * 3.0, -ry * 0.84);
        ctx.closePath();
        ctx.fillStyle = hw.primary.base;
        ctx.fill();
        ctx.strokeStyle = o;
        ctx.lineWidth = 1.0;
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
    }
  }

  ctx.restore();
};

// 11. Front accessory / motion trail
export const layerFrontTrail: LayerFn = (ctx, skeleton, _palette, look, dir) => {
  const trail = getTrail(look.trail);
  if (trail.kind === 'none' || skeleton.trailIntensity <= 0.05) {
    return;
  }

  const intensity = skeleton.trailIntensity;
  const dirSign = dir === 'side' ? -1 : 0;
  const bx = skeleton.shadowX + dirSign * 9.5;
  const by = skeleton.groundY - 2.2;

  ctx.save();
  if (trail.kind === 'dust') {
    ctx.globalAlpha = 0.35 + intensity * 0.45;
    ctx.fillStyle = trail.color;
    const spread = dir === 'side' ? 1 : 0;
    ctx.beginPath();
    ctx.arc(bx - spread * 2.0, by, 2.0 + intensity * 1.2, 0, Math.PI * 2);
    ctx.arc(bx - spread * 5.2, by - 1.4, 1.4 + intensity * 0.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (trail.kind === 'sparks') {
    ctx.globalAlpha = 0.5 + intensity * 0.45;
    ctx.strokeStyle = trail.color;
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    const sx = dir === 'side' ? skeleton.torsoCenter.x - 10.0 : skeleton.torsoCenter.x + 11.0;
    const sy = skeleton.torsoCenter.y;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 2.0);
    ctx.lineTo(sx - 3.6, sy - 0.5);
    ctx.lineTo(sx - 1.2, sy + 1.4);
    ctx.lineTo(sx - 4.4, sy + 3.0);
    ctx.stroke();
    ctx.fillStyle = trail.accent;
    ctx.beginPath();
    ctx.arc(sx + 1.2, sy - 4.2, 1.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (trail.kind === 'petals') {
    ctx.globalAlpha = 0.55 + intensity * 0.4;
    const px = dir === 'side' ? skeleton.torsoCenter.x - 10.5 : skeleton.torsoCenter.x - 11.5;
    const py = skeleton.torsoCenter.y + 1.0;
    ctx.fillStyle = trail.color;
    ctx.beginPath();
    ctx.ellipse(px, py - 2.5, 2.0, 1.1, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = trail.accent;
    ctx.beginPath();
    ctx.ellipse(px - 3.2, py + 2.8, 1.7, 0.95, 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (trail.kind === 'afterimage') {
    ctx.globalAlpha = 0.22 + intensity * 0.28;
    ctx.strokeStyle = trail.color;
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    const ex = dir === 'side' ? skeleton.torsoCenter.x - 10.5 : skeleton.torsoCenter.x;
    const ey = skeleton.torsoCenter.y;
    ctx.beginPath();
    ctx.moveTo(ex - 4.0, ey - 5.0);
    ctx.lineTo(ex + 2.0, ey - 5.0);
    ctx.moveTo(ex - 6.0, ey);
    ctx.lineTo(ex + 1.0, ey);
    ctx.moveTo(ex - 4.5, ey + 5.0);
    ctx.lineTo(ex + 2.0, ey + 5.0);
    ctx.stroke();
  }
  ctx.restore();
};

const LAYERS_FRONT_OR_SIDE: readonly LayerFn[] = [
  layerGroundShadow,
  layerHairBack,
  layerAccessoryBack,
  layerBackAccessory,
  layerLegsFeet,
  layerTorsoOutfit,
  layerHarness,
  layerArmsHands,
  layerOutfitDetails,
  layerHands,
  layerHead,
  layerFace,
  layerHeadwear,
  layerAccessoryFront,
  layerFrontTrail,
];

// In 'up' (back) view, the back accessory and long hair render over the torso.
const LAYERS_UP: readonly LayerFn[] = [
  layerGroundShadow,
  layerSkinBack,
  layerLegsFeet,
  layerTorsoOutfit,
  layerHarness,
  layerSkinTorsoOverlay,
  layerArmsHands,
  layerOutfitDetails,
  layerHands,
  layerAccessoryBack,
  layerBackAccessory,
  layerHairBack,
  layerHead,
  layerSkinHeadOverlay,
  layerFace,
  layerHeadwear,
  layerAccessoryFront,
  layerFrontTrail,
];

export function getLayerOrder(dir: Dir): readonly LayerFn[] {
  return dir === 'up' ? LAYERS_UP : LAYERS_FRONT_OR_SIDE;
}
