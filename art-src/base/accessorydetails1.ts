// base/accessoryDetails.ts — Core Accessory Extension Architecture + Batch 1 (Accessories 1–10)

import type { CosmeticDef } from './catalog';
import type { CharacterPalette, ToneRamp } from './palette';
import type { Dir } from './pose';
import {
  OUTLINE_W,
  drawCelCapsule,
  drawCelEllipse,
  drawCelRoundedRect,
} from './shapes';
import type { Skeleton } from './skeleton';

export interface DetailedAccessoryDef extends CosmeticDef {
  readonly patternId: string;
  readonly primary: ToneRamp;
  readonly accent: ToneRamp;
  readonly secondary?: ToneRamp;
}

export interface AccessoryRenderer {
  /** Drawn behind the torso/head (e.g. scarf tail, back of waist floatie). */
  readonly drawBack?: (
    ctx: CanvasRenderingContext2D,
    skeleton: Skeleton,
    acc: DetailedAccessoryDef,
    palette: CharacterPalette,
    dir: Dir
  ) => void;
  /** Drawn over the head/face/torso (front accessory layer). */
  readonly drawFront: (
    ctx: CanvasRenderingContext2D,
    skeleton: Skeleton,
    acc: DetailedAccessoryDef,
    palette: CharacterPalette,
    dir: Dir
  ) => void;
}

const ACCESSORY_RENDERERS = new Map<string, AccessoryRenderer>();

export function registerAccessoryRenderer(
  patternId: string,
  renderer: AccessoryRenderer
): void {
  ACCESSORY_RENDERERS.set(patternId, renderer);
}

export function getAccessoryRenderer(patternId: string): AccessoryRenderer | undefined {
  return ACCESSORY_RENDERERS.get(patternId);
}

// ============================================================================
// SHARED DETERMINISTIC ACCESSORY HELPERS
// ============================================================================

export function withAccHeadTransform(
  ctx: CanvasRenderingContext2D,
  skeleton: Skeleton,
  fn: (rx: number, ry: number) => void
): void {
  ctx.save();
  ctx.translate(skeleton.headCenter.x, skeleton.headCenter.y);
  ctx.rotate(skeleton.headTilt);
  fn(skeleton.headRx, skeleton.headRy);
  ctx.restore();
}

export function withAccTorsoTransform(
  ctx: CanvasRenderingContext2D,
  skeleton: Skeleton,
  fn: (cx: number, topY: number, botY: number, bellyRx: number) => void
): void {
  const cx = skeleton.torsoCenter.x;
  ctx.save();
  ctx.translate(cx, skeleton.torsoCenter.y);
  ctx.rotate(skeleton.torsoTilt);
  ctx.translate(-cx, -skeleton.torsoCenter.y);
  fn(cx, skeleton.torsoTop.y, skeleton.torsoBottom.y, skeleton.torsoBellyRx);
  ctx.restore();
}

export function drawStarClip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  outline: string,
  rot: number = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.48;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 0.65;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

export function drawDaisy(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  petalColor: string,
  centerColor: string,
  outline: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = petalColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 0.5;
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI * 2) / 6;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.45, r * 0.28, a, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = centerColor;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// BATCH 1 CATALOG (ACCESSORIES 1–10)
// ============================================================================

export const ACCESSORIES_BATCH_1: readonly DetailedAccessoryDef[] = [
  {
    id: 101,
    name: 'Cat-Ear Headphones',
    rarity: 'rare',
    unlockLevel: 4,
    patternId: 'cat_ear_headphones',
    primary: { base: '#343240', shadow: '#1d1b26', light: '#535066' },
    accent: { base: '#ff6ba3', shadow: '#cc4177', light: '#ffa8c9' },
  },
  {
    id: 102,
    name: 'Tiny Head Duck',
    rarity: 'rare',
    unlockLevel: 3,
    patternId: 'head_duck',
    primary: { base: '#ffe052', shadow: '#d9b526', light: '#fff3a6' },
    accent: { base: '#ff8533', shadow: '#cc5e14', light: '#ffb37d' },
  },
  {
    id: 103,
    name: 'Oversized Round Glasses',
    rarity: 'common',
    unlockLevel: 1,
    patternId: 'round_glasses',
    primary: { base: '#383230', shadow: '#1f1b1a', light: '#5c5350' },
    accent: { base: '#d4f2ff', shadow: '#a3d8f0', light: '#ffffff' },
  },
  {
    id: 104,
    name: 'Pastel Star Hair Clips',
    rarity: 'common',
    unlockLevel: 2,
    patternId: 'star_hair_clips',
    primary: { base: '#ffe27a', shadow: '#d9b84a', light: '#fff5ba' },
    accent: { base: '#ffa3c4', shadow: '#d67899', light: '#ffd1e2' },
    secondary: { base: '#99e2ff', shadow: '#6bb8d9', light: '#d1f3ff' },
  },
  {
    id: 105,
    name: 'Chunky Knit Scarf',
    rarity: 'common',
    unlockLevel: 2,
    patternId: 'chunky_scarf',
    primary: { base: '#c94f59', shadow: '#99323b', light: '#e87982' },
    accent: { base: '#f5ead6', shadow: '#d6c6aa', light: '#ffffff' },
  },
  {
    id: 106,
    name: 'Daisy Flower Crown',
    rarity: 'rare',
    unlockLevel: 4,
    patternId: 'daisy_crown',
    primary: { base: '#ffffff', shadow: '#dce0e6', light: '#ffffff' },
    accent: { base: '#ffd447', shadow: '#d6a81c', light: '#ffeb99' },
    secondary: { base: '#6cc25b', shadow: '#49943b', light: '#99e38a' },
  },
  {
    id: 107,
    name: 'Nose Band-Aid',
    rarity: 'common',
    unlockLevel: 1,
    patternId: 'nose_bandaid',
    primary: { base: '#f0cfa8', shadow: '#cca67a', light: '#ffe7c9' },
    accent: { base: '#faf0e1', shadow: '#decbb1', light: '#ffffff' },
  },
  {
    id: 108,
    name: 'Shoulder Mini Plushie',
    rarity: 'epic',
    unlockLevel: 9,
    patternId: 'shoulder_plushie',
    primary: { base: '#c48f60', shadow: '#996a41', light: '#e3b286' },
    accent: { base: '#f5e2c8', shadow: '#d6be9e', light: '#fff6e8' },
    secondary: { base: '#e8687a', shadow: '#bd4455', light: '#ff96a5' },
  },
  {
    id: 109,
    name: 'French Beret',
    rarity: 'common',
    unlockLevel: 3,
    patternId: 'french_beret',
    primary: { base: '#b53847', shadow: '#85202c', light: '#d95b6a' },
    accent: { base: '#3d2226', shadow: '#211013', light: '#5c373d' },
  },
  {
    id: 110,
    name: 'Pearl Necklace',
    rarity: 'rare',
    unlockLevel: 5,
    patternId: 'pearl_necklace',
    primary: { base: '#faf7f2', shadow: '#d6cfc5', light: '#ffffff' },
    accent: { base: '#f0d27a', shadow: '#c4a44b', light: '#fff0b3' },
  },
];

// ============================================================================
// BATCH 1 RENDERERS (ACCESSORIES 1–10)
// ============================================================================

// 1. Cat-ear gaming headphones
registerAccessoryRenderer('cat_ear_headphones', {
  drawFront(ctx, skeleton, acc, palette, dir) {
    const o = palette.outline;
    withAccHeadTransform(ctx, skeleton, (rx, ry) => {
      // Curved padded headband arcing over the head
      ctx.beginPath();
      ctx.ellipse(0, -1.2, rx * 1.08, ry * 0.96, 0, Math.PI * 1.04, Math.PI * 1.96);
      ctx.strokeStyle = o;
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = acc.primary.base;
      ctx.lineWidth = 1.9;
      ctx.stroke();

      // Glowing RGB cat ears mounted on the headband
      const drawCatEar = (ex: number, ey: number, rot: number): void => {
        ctx.save();
        ctx.translate(ex, ey);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.moveTo(-2.4, 1.2);
        ctx.lineTo(0, -3.4);
        ctx.lineTo(2.4, 1.2);
        ctx.closePath();
        ctx.fillStyle = acc.primary.base;
        ctx.fill();
        ctx.strokeStyle = o;
        ctx.lineWidth = 0.95;
        ctx.lineJoin = 'round';
        ctx.stroke();
        // Glowing pink LED inner triangle
        ctx.beginPath();
        ctx.moveTo(-1.1, 0.7);
        ctx.lineTo(0, -1.7);
        ctx.lineTo(1.1, 0.7);
        ctx.closePath();
        ctx.fillStyle = acc.accent.base;
        ctx.fill();
        ctx.restore();
      };

      if (dir === 'side') {
        drawCatEar(-0.8, -ry * 1.06, -0.1);
        // Chunky over-ear gaming cup + RGB ring + boom mic
        drawCelEllipse(ctx, -1.2, 0.6, 3.3, 4.0, acc.primary, o, 1.0);
        ctx.strokeStyle = acc.accent.base;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.ellipse(-1.2, 0.6, 1.8, 2.3, 0, 0, Math.PI * 2);
        ctx.stroke();
        // Boom mic sweeping forward
        ctx.strokeStyle = o;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(0.8, 2.8);
        ctx.quadraticCurveTo(4.2, 4.6, 6.6, 3.6);
        ctx.stroke();
        drawCelEllipse(ctx, 6.8, 3.5, 1.0, 0.85, acc.accent, o, 0.65);
      } else {
        drawCatEar(-6.2, -ry * 0.92, -0.35);
        drawCatEar(6.2, -ry * 0.92, 0.35);
        // Twin over-ear cups
        drawCelRoundedRect(ctx, -rx * 1.18, -2.4, 3.1, 6.2, 1.3, acc.primary, o, 0.95);
        drawCelRoundedRect(ctx, rx * 1.18 - 3.1, -2.4, 3.1, 6.2, 1.3, acc.primary, o, 0.95);
        // Pink LED accents on cups
        ctx.fillStyle = acc.accent.base;
        ctx.fillRect(-rx * 1.14, -1.0, 1.1, 3.4);
        ctx.fillRect(rx * 1.14 - 1.1, -1.0, 1.1, 3.4);
      }
    });
  },
});

// 2. Tiny duck sitting on the head
registerAccessoryRenderer('head_duck', {
  drawFront(ctx, skeleton, acc, palette, dir) {
    const o = palette.outline;
    withAccHeadTransform(ctx, skeleton, (_rx, ry) => {
      const y = -ry - 1.6;
      // Plump round rubber-duck body
      drawCelEllipse(ctx, 0, y + 0.6, 3.8, 2.6, acc.primary, o, 0.95);
      // Little duck head
      const hx = dir === 'side' ? 2.2 : 0;
      drawCelEllipse(ctx, hx, y - 1.6, 2.4, 2.2, acc.primary, o, 0.95);
      // Orange beak
      if (dir !== 'up') {
        const bx = dir === 'side' ? hx + 2.4 : 0;
        drawCelEllipse(ctx, bx, y - 1.1, 1.25, 0.72, acc.accent, o, 0.7);
        // Tiny bead eyes
        ctx.fillStyle = o;
        if (dir === 'side') {
          ctx.beginPath();
          ctx.arc(hx + 1.0, y - 2.0, 0.48, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(-0.9, y - 2.0, 0.45, 0, Math.PI * 2);
          ctx.arc(0.9, y - 2.0, 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Cute side wing
      drawCelEllipse(ctx, dir === 'side' ? -0.6 : -2.2, y + 0.8, 1.5, 0.95, acc.primary, o, 0.75, -0.2);
    });
  },
});

// 3. Oversized round glasses
registerAccessoryRenderer('round_glasses', {
  drawFront(ctx, skeleton, acc, palette, dir) {
    if (dir === 'up') {
      return;
    }
    const o = palette.outline;
    withAccHeadTransform(ctx, skeleton, () => {
      const drawLens = (lx: number, ly: number, r: number): void => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(lx, ly, r, 0, Math.PI * 2);
        ctx.fillStyle = acc.accent.base;
        ctx.globalAlpha = 0.28;
        ctx.fill();
        ctx.globalAlpha = 1;
        // Diagonal lens shine
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(lx - r * 0.45, ly - r * 0.2);
        ctx.lineTo(lx - r * 0.1, ly - r * 0.55);
        ctx.stroke();
        // Frame rim
        ctx.strokeStyle = acc.primary.base;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.arc(lx, ly, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      };

      if (dir === 'side') {
        drawLens(5.4, 0.5, 3.0);
        // Temple arm going back
        ctx.strokeStyle = o;
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(2.4, 0.3);
        ctx.lineTo(-2.4, 0.1);
        ctx.stroke();
      } else {
        drawLens(-3.9, 0.5, 3.2);
        drawLens(3.9, 0.5, 3.2);
        // Nose bridge
        ctx.strokeStyle = acc.primary.base;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-0.7, 0.5);
        ctx.quadraticCurveTo(0, -0.2, 0.7, 0.5);
        ctx.stroke();
      }
    });
  },
});

// 4. Pastel star-shaped hair clips
registerAccessoryRenderer('star_hair_clips', {
  drawFront(ctx, skeleton, acc, palette, dir) {
    const o = palette.outline;
    const blue = acc.secondary?.base ?? '#99e2ff';
    withAccHeadTransform(ctx, skeleton, (rx, ry) => {
      if (dir === 'side') {
        drawStarClip(ctx, -1.6, -ry * 0.52, 2.5, acc.primary.base, o, -0.2);
        drawStarClip(ctx, -4.6, -ry * 0.3, 2.0, acc.accent.base, o, 0.25);
      } else {
        drawStarClip(ctx, -rx * 0.58, -ry * 0.54, 2.4, acc.primary.base, o, -0.2);
        drawStarClip(ctx, -rx * 0.76, -ry * 0.24, 1.9, acc.accent.base, o, 0.25);
        drawStarClip(ctx, rx * 0.62, -ry * 0.48, 2.2, blue, o, 0.18);
      }
    });
  },
});

// 5. Cozy chunky knit scarf
registerAccessoryRenderer('chunky_scarf', {
  drawBack(ctx, skeleton, acc, palette, dir) {
    if (dir === 'down') {
      return;
    }
    const o = palette.outline;
    withAccTorsoTransform(ctx, skeleton, (cx, topY) => {
      // Fluttering scarf tail behind back/side
      const sway = skeleton.state === 'dash' ? -3.2 : skeleton.state === 'walk' ? -1.2 : 0;
      const sx = dir === 'side' ? cx - 4.8 + sway : cx + 2.4;
      drawCelRoundedRect(ctx, sx - 2.2, topY + 1.2, 4.4, 9.2, 1.4, acc.primary, o, 0.95);
      // Cream knit stripe near fringe
      ctx.fillStyle = acc.accent.base;
      ctx.fillRect(sx - 1.8, topY + 7.6, 3.6, 1.4);
    });
  },
  drawFront(ctx, skeleton, acc, palette, dir) {
    const o = palette.outline;
    withAccTorsoTransform(ctx, skeleton, (cx, topY, _botY, bellyRx) => {
      // Thick plush neck wrap sitting right under the chin
      drawCelRoundedRect(
        ctx,
        cx - bellyRx - 0.6,
        topY - 1.4,
        (bellyRx + 0.6) * 2,
        4.2,
        2.0,
        acc.primary,
        o,
        OUTLINE_W
      );
      // Ribbed knit texture marks
      ctx.strokeStyle = acc.primary.shadow;
      ctx.lineWidth = 0.7;
      for (let x = cx - bellyRx + 1.6; x <= cx + bellyRx - 1.6; x += 2.6) {
        ctx.beginPath();
        ctx.moveTo(x, topY - 0.8);
        ctx.lineTo(x - 0.6, topY + 2.2);
        ctx.stroke();
      }
      // Hanging front scarf tail with cream stripe & fringe
      if (dir === 'down') {
        drawCelRoundedRect(ctx, cx + 1.8, topY + 1.6, 3.8, 7.6, 1.2, acc.primary, o, 0.95);
        ctx.fillStyle = acc.accent.base;
        ctx.fillRect(cx + 2.1, topY + 6.8, 3.2, 1.2);
      }
    });
  },
});

// 6. Daisy flower crown
registerAccessoryRenderer('daisy_crown', {
  drawFront(ctx, skeleton, acc, palette) {
    const o = palette.outline;
    const leaf = acc.secondary?.base ?? '#6cc25b';
    withAccHeadTransform(ctx, skeleton, (rx, ry) => {
      const y = -ry * 0.62;
      // Green woven stem halo
      ctx.strokeStyle = leaf;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, y, rx * 0.92, 2.2, 0, 0, Math.PI);
      ctx.stroke();

      // Five crisp white daisies around the brow
      drawDaisy(ctx, -rx * 0.72, y + 0.4, 2.1, acc.primary.base, acc.accent.base, o);
      drawDaisy(ctx, -rx * 0.36, y + 1.4, 2.3, acc.primary.base, acc.accent.base, o);
      drawDaisy(ctx, 0, y + 1.7, 2.5, acc.primary.base, acc.accent.base, o);
      drawDaisy(ctx, rx * 0.36, y + 1.4, 2.3, acc.primary.base, acc.accent.base, o);
      drawDaisy(ctx, rx * 0.72, y + 0.4, 2.1, acc.primary.base, acc.accent.base, o);
    });
  },
});

// 7. Cute band-aid across the nose
registerAccessoryRenderer('nose_bandaid', {
  drawFront(ctx, skeleton, acc, palette, dir) {
    if (dir === 'up') {
      return;
    }
    const o = palette.outline;
    withAccHeadTransform(ctx, skeleton, () => {
      const bx = dir === 'side' ? 4.8 : 0;
      const by = 1.6;
      const bw = dir === 'side' ? 4.6 : 6.4;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(dir === 'side' ? -0.1 : -0.08);
      drawCelRoundedRect(ctx, -bw * 0.5, -1.25, bw, 2.5, 1.0, acc.primary, o, 0.75);
      // Center gauze pad
      ctx.fillStyle = acc.accent.base;
      ctx.fillRect(-1.1, -0.9, 2.2, 1.8);
      // Tiny adhesive dots
      ctx.fillStyle = acc.primary.shadow;
      ctx.beginPath();
      ctx.arc(-bw * 0.32, 0, 0.32, 0, Math.PI * 2);
      ctx.arc(bw * 0.32, 0, 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  },
});

// 8. Mini plushie perched on the shoulder
registerAccessoryRenderer('shoulder_plushie', {
  drawFront(ctx, skeleton, acc, palette, dir) {
    const o = palette.outline;
    const ribbon = acc.secondary ?? acc.accent;
    const anchor = dir === 'side' ? skeleton.rightShoulder : skeleton.leftShoulder;
    const px = dir === 'side' ? anchor.x - 1.2 : anchor.x - 1.4;
    const py = anchor.y - 2.6;

    ctx.save();
    // Little sitting teddy plushie body
    drawCelEllipse(ctx, px, py + 1.4, 2.3, 2.1, acc.primary, o, 0.8);
    // Tiny ears
    drawCelEllipse(ctx, px - 1.7, py - 2.5, 0.95, 0.95, acc.primary, o, 0.7);
    drawCelEllipse(ctx, px + 1.7, py - 2.5, 0.95, 0.95, acc.primary, o, 0.7);
    // Plushie head
    drawCelEllipse(ctx, px, py - 1.2, 2.2, 1.9, acc.primary, o, 0.8);
    if (dir !== 'up') {
      drawCelEllipse(ctx, px, py - 0.7, 1.0, 0.75, acc.accent, o, 0.55);
      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.arc(px - 0.8, py - 1.5, 0.38, 0, Math.PI * 2);
      ctx.arc(px + 0.8, py - 1.5, 0.38, 0, Math.PI * 2);
      ctx.fill();
    }
    // Tiny red bow tie
    drawCelEllipse(ctx, px, py + 0.4, 1.1, 0.6, ribbon, o, 0.55);
    ctx.restore();
  },
});

// 9. French beret
registerAccessoryRenderer('french_beret', {
  drawFront(ctx, skeleton, acc, palette, dir) {
    const o = palette.outline;
    withAccHeadTransform(ctx, skeleton, (rx, ry) => {
      ctx.save();
      ctx.translate(dir === 'side' ? -1.4 : 1.6, -ry * 0.82);
      ctx.rotate(dir === 'side' ? -0.18 : 0.16);
      // Slouchy pancake beret dome
      drawCelEllipse(ctx, 0, 0, rx * 0.96, 3.9, acc.primary, o, OUTLINE_W);
      // Iconic little beret stem nib on top
      drawCelCapsule(ctx, 0, -3.5, 0.6, -5.2, 0.65, acc.accent, o, 0.8);
      ctx.restore();
    });
  },
});

// 10. Pearl necklace
registerAccessoryRenderer('pearl_necklace', {
  drawFront(ctx, skeleton, acc, palette, dir) {
    const o = palette.outline;
    withAccTorsoTransform(ctx, skeleton, (cx, topY) => {
      const count = dir === 'side' ? 5 : 7;
      const span = dir === 'side' ? 7.0 : 10.2;
      for (let i = 0; i < count; i += 1) {
        const t = i / (count - 1);
        const px = cx - span * 0.5 + t * span + (dir === 'side' ? 1.0 : 0);
        const sag = Math.sin(t * Math.PI) * 2.4;
        const py = topY + 0.6 + sag;
        drawCelEllipse(ctx, px, py, 1.05, 1.05, acc.primary, o, 0.65);
      }
      // Small golden clasp/pendant drop in center
      if (dir === 'down') {
        drawCelEllipse(ctx, cx, topY + 4.0, 1.0, 1.15, acc.accent, o, 0.65);
      }
    });
  },
});
