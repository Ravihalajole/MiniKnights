// base/hairDetails.ts — Core Hairstyle Extension Architecture + Batch 1 (Hairstyles 1–10)

import type { HeadwearDef } from './catalog';
import type { CharacterPalette, ToneRamp } from './palette';
import type { Dir } from './pose';
import {
  OUTLINE_W,
  drawCelCapsule,
  drawCelEllipse,
  drawCelRoundedRect,
  eggPath,
} from './shapes';
import type { Skeleton } from './skeleton';

export interface DetailedHairDef extends HeadwearDef {
  readonly patternId: string;
  readonly secondary?: ToneRamp;
}

export interface HairRenderer {
  /** Drawn behind the head/torso (long waves, low pigtails, wolf-cut tails, jellyfish skirt). */
  readonly drawBack?: (
    ctx: CanvasRenderingContext2D,
    skeleton: Skeleton,
    hair: DetailedHairDef,
    palette: CharacterPalette,
    dir: Dir
  ) => void;
  /** Drawn over the head (crown volume, bangs, buns, clips, sprouts, crowns). */
  readonly drawFront: (
    ctx: CanvasRenderingContext2D,
    skeleton: Skeleton,
    hair: DetailedHairDef,
    palette: CharacterPalette,
    dir: Dir
  ) => void;
}

const HAIR_RENDERERS = new Map<string, HairRenderer>();

export function registerHairRenderer(patternId: string, renderer: HairRenderer): void {
  HAIR_RENDERERS.set(patternId, renderer);
}

export function getHairRenderer(patternId: string): HairRenderer | undefined {
  return HAIR_RENDERERS.get(patternId);
}

// ============================================================================
// SHARED DETERMINISTIC HAIR HELPERS
// ============================================================================

export function withHeadTransform(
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

export function drawHairCap(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  ramp: ToneRamp,
  outline: string,
  coverRatio: number = 0.42
): void {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, -ry * (1 - coverRatio), rx * 1.04, ry * (coverRatio + 0.28), 0, Math.PI, Math.PI * 2);
  ctx.quadraticCurveTo(rx * 1.04, -ry * (1 - coverRatio * 1.8), 0, -ry * (1 - coverRatio * 1.65));
  ctx.quadraticCurveTo(-rx * 1.04, -ry * (1 - coverRatio * 1.8), -rx * 1.04, -ry * (1 - coverRatio));
  ctx.closePath();
  ctx.fillStyle = ramp.base;
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = ramp.shadow;
  ctx.fillRect(rx * 0.25, -ry * 1.3, rx, ry * 1.6);
  ctx.beginPath();
  ctx.ellipse(-rx * 0.34, -ry * 0.68, rx * 0.38, ry * 0.16, -0.22, 0, Math.PI * 2);
  ctx.fillStyle = ramp.light;
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = outline;
  ctx.lineWidth = OUTLINE_W;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

export function drawMiniRibbonBow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  ramp: ToneRamp,
  outline: string,
  rot: number = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  ctx.fillStyle = ramp.base;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 0.75;
  ctx.lineJoin = 'round';
  for (let side = -1; side <= 1; side += 2) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(side * 1.8, -1.9, side * 3.4, -1.2, side * 3.1, 0.2);
    ctx.bezierCurveTo(side * 2.9, 1.5, side * 1.4, 1.4, 0, 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0.15, 0.85, 0, Math.PI * 2);
  ctx.fillStyle = ramp.light;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawHairFlower(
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
  ctx.lineWidth = 0.55;
  for (let i = 0; i < 5; i += 1) {
    const a = (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58, r * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2);
  ctx.fillStyle = centerColor;
  ctx.fill();
  ctx.restore();
}

export function drawBackHeadFill(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  ramp: ToneRamp,
  outline: string
): void {
  ctx.save();
  eggPath(ctx, 0, 0, rx * 1.03, ry * 1.02);
  ctx.fillStyle = ramp.base;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = ramp.shadow;
  ctx.beginPath();
  ctx.ellipse(rx * 0.3, ry * 0.35, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-rx * 0.18, -ry * 0.18, rx * 0.92, ry * 0.88, 0, 0, Math.PI * 2);
  ctx.fillStyle = ramp.base;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-rx * 0.3, -ry * 0.42, rx * 0.4, ry * 0.2, -0.3, 0, Math.PI * 2);
  ctx.fillStyle = ramp.light;
  ctx.fill();
  ctx.restore();
  eggPath(ctx, 0, 0, rx * 1.03, ry * 1.02);
  ctx.strokeStyle = outline;
  ctx.lineWidth = OUTLINE_W;
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// BATCH 1 CATALOG (HAIRSTYLES 1–10)
// ============================================================================

export const HAIR_BATCH_1: readonly DetailedHairDef[] = [
  {
    id: 101,
    name: 'Twin Space Buns',
    rarity: 'common',
    unlockLevel: 1,
    kind: 'beanie',
    patternId: 'space_buns',
    primary: { base: '#4a3845', shadow: '#30222c', light: '#6e5667' },
    accent: { base: '#f58ca8', shadow: '#cc6481', light: '#ffb8cc' },
  },
  {
    id: 102,
    name: 'Fluffy Cloud Afro',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'beanie',
    patternId: 'cloud_afro',
    primary: { base: '#3d302c', shadow: '#261c19', light: '#5c4943' },
    accent: { base: '#705a53', shadow: '#4f3e38', light: '#8f756d' },
  },
  {
    id: 103,
    name: 'Soft Wolf Cut',
    rarity: 'rare',
    unlockLevel: 4,
    kind: 'beanie',
    patternId: 'wolf_cut',
    primary: { base: '#594842', shadow: '#3d2f2b', light: '#7d6860' },
    accent: { base: '#ffd166', shadow: '#d6a63c', light: '#ffe8a6' },
    secondary: { base: '#ff7fa3', shadow: '#d6567b', light: '#ffb0c7' },
  },
  {
    id: 104,
    name: 'Tiny Green Sprout',
    rarity: 'common',
    unlockLevel: 1,
    kind: 'horns',
    patternId: 'green_sprout',
    primary: { base: '#6bc45e', shadow: '#48993d', light: '#99e68e' },
    accent: { base: '#4a7a3e', shadow: '#305427', light: '#6ba35d' },
  },
  {
    id: 105,
    name: 'Low Twin Pigtails',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'beanie',
    patternId: 'low_pigtails',
    primary: { base: '#b8764b', shadow: '#8c532e', light: '#d99a6f' },
    accent: { base: '#e85d6b', shadow: '#bd3b48', light: '#ff8a96' },
  },
  {
    id: 106,
    name: 'Classic Blunt Bob',
    rarity: 'common',
    unlockLevel: 1,
    kind: 'beanie',
    patternId: 'classic_bob',
    primary: { base: '#2e2b36', shadow: '#1a1821', light: '#4d4859' },
    accent: { base: '#6e6880', shadow: '#4b4659', light: '#928ba6' },
  },
  {
    id: 107,
    name: 'Braided Flower Crown',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'crown',
    patternId: 'flower_crown',
    primary: { base: '#d9b36c', shadow: '#b08943', light: '#f2d394' },
    accent: { base: '#ff94b2', shadow: '#d66b89', light: '#ffc4d6' },
    secondary: { base: '#7ec977', shadow: '#579e51', light: '#a9e6a3' },
  },
  {
    id: 108,
    name: 'Messy High Bun',
    rarity: 'common',
    unlockLevel: 3,
    kind: 'beanie',
    patternId: 'messy_high_bun',
    primary: { base: '#7d523d', shadow: '#593625', light: '#a37158' },
    accent: { base: '#d98a5b', shadow: '#b06438', light: '#f2ad83' },
  },
  {
    id: 109,
    name: 'Curly Bob & Headband',
    rarity: 'rare',
    unlockLevel: 4,
    kind: 'beanie',
    patternId: 'curly_headband',
    primary: { base: '#5e3d35', shadow: '#3d241e', light: '#855a50' },
    accent: { base: '#b3e3d5', shadow: '#84bda9', light: '#daf5ed' },
  },
  {
    id: 110,
    name: 'Heart Ahoge',
    rarity: 'rare',
    unlockLevel: 3,
    kind: 'horns',
    patternId: 'heart_ahoge',
    primary: { base: '#d96e8c', shadow: '#ad4966', light: '#f59ab4' },
    accent: { base: '#ffd1e0', shadow: '#e0a4b8', light: '#fff0f5' },
  },
];

// ============================================================================
// BATCH 1 RENDERERS (HAIRSTYLES 1–10)
// ============================================================================

// 1. Twin space buns with ribbons
registerHairRenderer('space_buns', {
  drawFront(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      if (dir === 'up') {
        drawBackHeadFill(ctx, rx, ry, hair.primary, o);
      } else {
        drawHairCap(ctx, rx, ry, hair.primary, o, 0.44);
        // Cute center-parted bangs
        if (dir === 'down') {
          drawCelEllipse(ctx, -4.4, -ry * 0.45, 4.6, 2.5, hair.primary, o, 0.9, -0.2);
          drawCelEllipse(ctx, 4.4, -ry * 0.45, 4.6, 2.5, hair.primary, o, 0.9, 0.2);
        }
      }

      if (dir === 'side') {
        drawCelEllipse(ctx, -4.2, -ry * 0.88, 3.8, 3.6, hair.primary, o, 1.0);
        drawMiniRibbonBow(ctx, -2.0, -ry * 0.68, 0.9, hair.accent, o, 0.45);
      } else {
        for (let side = -1; side <= 1; side += 2) {
          drawCelEllipse(ctx, side * 8.2, -ry * 0.82, 3.8, 3.6, hair.primary, o, 1.0);
          drawMiniRibbonBow(ctx, side * 6.4, -ry * 0.56, 0.85, hair.accent, o, side * 0.42);
        }
      }
    });
  },
});

// 2. Fluffy cloud afro
registerHairRenderer('cloud_afro', {
  drawBack(ctx, skeleton, hair, palette, dir) {
    if (dir === 'up') {
      return;
    }
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      // Big puffy halo behind head
      const puffs: readonly [number, number, number][] = [
        [-rx * 0.85, -ry * 0.15, 4.6],
        [rx * 0.85, -ry * 0.15, 4.6],
        [-rx * 0.72, -ry * 0.72, 4.8],
        [rx * 0.72, -ry * 0.72, 4.8],
        [0, -ry * 0.98, 5.4],
      ];
      for (let i = 0; i < puffs.length; i += 1) {
        const [px, py, r] = puffs[i]!;
        drawCelEllipse(ctx, px, py, r, r * 0.92, hair.primary, o, 1.0);
      }
    });
  },
  drawFront(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      if (dir === 'up') {
        // Full fluffy cloud silhouette covering back of head
        drawCelEllipse(ctx, 0, -2.2, rx * 1.24, ry * 1.15, hair.primary, o, 1.05);
      }
      // Scalloped cloud puffs framing the top hairline
      const topPuffs: readonly [number, number, number][] =
        dir === 'side'
          ? [
              [-6.4, -ry * 0.55, 4.2],
              [-1.5, -ry * 0.92, 4.6],
              [4.2, -ry * 0.72, 3.8],
            ]
          : [
              [-7.2, -ry * 0.62, 3.8],
              [-3.2, -ry * 0.92, 4.2],
              [1.8, -ry * 0.94, 4.3],
              [6.8, -ry * 0.66, 3.8],
            ];
      for (let i = 0; i < topPuffs.length; i += 1) {
        const [px, py, r] = topPuffs[i]!;
        drawCelEllipse(ctx, px, py, r, r * 0.88, hair.primary, o, 0.95);
      }
    });
  },
});

// 3. Soft wolf cut with hair clips
registerHairRenderer('wolf_cut', {
  drawBack(ctx, skeleton, hair, palette, dir) {
    if (dir === 'up') {
      return;
    }
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      // Shaggy flared wolf-cut mullet layers peeking behind the neck
      ctx.beginPath();
      ctx.moveTo(-rx * 0.95, 0);
      ctx.lineTo(-rx * 1.18, ry * 0.95);
      ctx.lineTo(-rx * 0.65, ry * 0.78);
      ctx.lineTo(-rx * 0.8, ry * 1.28);
      ctx.lineTo(0, ry * 1.05);
      ctx.lineTo(rx * 0.8, ry * 1.28);
      ctx.lineTo(rx * 0.65, ry * 0.78);
      ctx.lineTo(rx * 1.18, ry * 0.95);
      ctx.lineTo(rx * 0.95, 0);
      ctx.closePath();
      ctx.fillStyle = hair.primary.shadow;
      ctx.fill();
      ctx.strokeStyle = o;
      ctx.lineWidth = OUTLINE_W;
      ctx.lineJoin = 'round';
      ctx.stroke();
    });
  },
  drawFront(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      if (dir === 'up') {
        drawBackHeadFill(ctx, rx, ry, hair.primary, o);
        // Layered shaggy ends on back
        drawCelEllipse(ctx, -5.5, ry * 0.85, 3.2, 2.2, hair.primary, o, 0.9, -0.4);
        drawCelEllipse(ctx, 5.5, ry * 0.85, 3.2, 2.2, hair.primary, o, 0.9, 0.4);
        return;
      }
      drawHairCap(ctx, rx, ry, hair.primary, o, 0.48);
      // Wispy choppy bangs + face-framing side locks
      drawCelCapsule(ctx, -rx * 0.88, -ry * 0.25, -rx * 0.96, ry * 0.62, 1.9, hair.primary, o, 0.95);
      if (dir === 'down') {
        drawCelCapsule(ctx, rx * 0.88, -ry * 0.25, rx * 0.96, ry * 0.62, 1.9, hair.primary, o, 0.95);
        // Twin colorful snap hair clips on the left temple
        drawCelRoundedRect(ctx, -7.8, -ry * 0.44, 3.4, 1.1, 0.5, hair.accent, o, 0.65);
        drawCelRoundedRect(
          ctx,
          -7.4,
          -ry * 0.26,
          3.2,
          1.1,
          0.5,
          hair.secondary ?? hair.accent,
          o,
          0.65
        );
      } else {
        drawCelRoundedRect(ctx, -2.2, -ry * 0.42, 3.4, 1.1, 0.5, hair.accent, o, 0.65);
      }
    });
  },
});

// 4. Tiny green leaf/sprout on top
registerHairRenderer('green_sprout', {
  drawFront(ctx, skeleton, hair, palette) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (_rx, ry) => {
      // Curved tender stem
      ctx.strokeStyle = o;
      ctx.lineWidth = 1.25;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -ry + 1.2);
      ctx.quadraticCurveTo(-0.5, -ry - 2.6, 0.4, -ry - 4.2);
      ctx.stroke();

      // Two perky cel-shaded leaves
      drawCelEllipse(ctx, -2.5, -ry - 4.2, 2.8, 1.35, hair.primary, o, 0.85, 0.35);
      drawCelEllipse(ctx, 2.8, -ry - 4.6, 2.6, 1.25, hair.primary, o, 0.85, -0.4);
    });
  },
});

// 5. Low twin pigtails
registerHairRenderer('low_pigtails', {
  drawBack(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      if (dir === 'side') {
        drawCelEllipse(ctx, -rx * 0.82, ry * 0.65, 3.4, 5.2, hair.primary, o, 0.95, 0.28);
        drawCelEllipse(ctx, -rx * 0.72, ry * 0.22, 1.5, 1.2, hair.accent, o, 0.75);
      } else {
        for (let side = -1; side <= 1; side += 2) {
          drawCelEllipse(ctx, side * (rx * 0.92), ry * 0.68, 3.4, 5.2, hair.primary, o, 0.95, side * -0.25);
          drawCelEllipse(ctx, side * (rx * 0.84), ry * 0.22, 1.5, 1.2, hair.accent, o, 0.75);
        }
      }
    });
  },
  drawFront(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      if (dir === 'up') {
        drawBackHeadFill(ctx, rx, ry, hair.primary, o);
      } else {
        drawHairCap(ctx, rx, ry, hair.primary, o, 0.45);
      }
    });
  },
});

// 6. Classic bob with blunt bangs
registerHairRenderer('classic_bob', {
  drawFront(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      if (dir === 'up') {
        drawBackHeadFill(ctx, rx, ry, hair.primary, o);
        drawCelRoundedRect(ctx, -rx * 1.02, ry * 0.2, rx * 2.04, ry * 0.75, 2.2, hair.primary, o, 1.0);
        return;
      }
      drawHairCap(ctx, rx, ry, hair.primary, o, 0.44);
      if (dir === 'down') {
        // Straight blunt bangs across forehead
        drawCelRoundedRect(ctx, -rx * 0.85, -ry * 0.74, rx * 1.7, 4.4, 1.2, hair.primary, o, 0.95);
        // Curved inward-tucking bob side curtains
        drawCelCapsule(ctx, -rx * 0.92, -ry * 0.35, -rx * 0.9, ry * 0.68, 2.1, hair.primary, o, 0.95);
        drawCelCapsule(ctx, rx * 0.92, -ry * 0.35, rx * 0.9, ry * 0.68, 2.1, hair.primary, o, 0.95);
      } else {
        drawCelCapsule(ctx, -rx * 0.68, -ry * 0.35, -rx * 0.65, ry * 0.68, 3.6, hair.primary, o, 0.95);
        drawCelRoundedRect(ctx, 1.0, -ry * 0.7, 6.2, 4.0, 1.1, hair.primary, o, 0.9);
      }
    });
  },
});

// 7. Braided flower crown
registerHairRenderer('flower_crown', {
  drawFront(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    const leaf = hair.secondary?.base ?? '#7ec977';
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      if (dir === 'up') {
        drawBackHeadFill(ctx, rx, ry, hair.primary, o);
      } else {
        drawHairCap(ctx, rx, ry, hair.primary, o, 0.42);
      }

      // Braided leafy vine band wrapping across the brow
      const y = -ry * 0.54;
      for (let x = -rx * 0.82; x <= rx * 0.82; x += 3.2) {
        ctx.fillStyle = leaf;
        ctx.beginPath();
        ctx.ellipse(x, y, 2.0, 1.15, (x * 0.1), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = o;
        ctx.lineWidth = 0.65;
        ctx.stroke();
      }

      // Blooming pastel flowers perched along the crown
      drawHairFlower(ctx, -rx * 0.56, y - 0.5, 2.1, hair.accent.base, '#ffe373', o);
      drawHairFlower(ctx, 0, y - 1.2, 2.4, '#ffffff', '#ffe373', o);
      drawHairFlower(ctx, rx * 0.56, y - 0.5, 2.1, hair.accent.light, '#ffe373', o);
    });
  },
});

// 8. Messy high bun with loose strands
registerHairRenderer('messy_high_bun', {
  drawFront(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      if (dir === 'up') {
        drawBackHeadFill(ctx, rx, ry, hair.primary, o);
      } else {
        drawHairCap(ctx, rx, ry, hair.primary, o, 0.42);
      }

      // Oversized slightly lopsided top bun
      const bx = dir === 'side' ? -1.4 : 0.4;
      drawCelEllipse(ctx, bx, -ry * 1.12, 4.8, 3.9, hair.primary, o, 1.0, 0.12);
      // Hair tie scrunchie
      drawCelRoundedRect(ctx, bx - 3.0, -ry * 0.88, 6.0, 1.6, 0.8, hair.accent, o, 0.8);

      // Loose wispy face-framing strands
      ctx.strokeStyle = o;
      ctx.lineWidth = 1.15;
      ctx.lineCap = 'round';
      if (dir === 'down') {
        ctx.beginPath();
        ctx.moveTo(-rx * 0.78, -ry * 0.35);
        ctx.quadraticCurveTo(-rx * 0.98, 0.8, -rx * 0.72, 3.6);
        ctx.moveTo(rx * 0.78, -ry * 0.35);
        ctx.quadraticCurveTo(rx * 0.98, 0.8, rx * 0.72, 3.6);
        ctx.stroke();
      } else if (dir === 'side') {
        ctx.beginPath();
        ctx.moveTo(2.4, -ry * 0.35);
        ctx.quadraticCurveTo(3.6, 0.8, 2.0, 3.4);
        ctx.stroke();
      }
    });
  },
});

// 9. Curly bob with a pastel headband
registerHairRenderer('curly_headband', {
  drawFront(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      if (dir === 'up') {
        drawBackHeadFill(ctx, rx, ry, hair.primary, o);
      } else {
        drawHairCap(ctx, rx, ry, hair.primary, o, 0.44);
      }

      // Bouncy curled bob puffs on left & right sides
      if (dir === 'side') {
        drawCelEllipse(ctx, -rx * 0.65, -1.0, 3.6, 3.4, hair.primary, o, 0.95);
        drawCelEllipse(ctx, -rx * 0.72, 3.6, 3.8, 3.4, hair.primary, o, 0.95);
      } else {
        for (let side = -1; side <= 1; side += 2) {
          drawCelEllipse(ctx, side * (rx * 0.92), -0.8, 3.1, 3.1, hair.primary, o, 0.95);
          drawCelEllipse(ctx, side * (rx * 0.96), 3.6, 3.3, 3.1, hair.primary, o, 0.95);
        }
      }

      // Smooth curved pastel satin headband across the crown
      ctx.beginPath();
      ctx.ellipse(0, -ry * 0.44, rx * 1.0, ry * 0.56, 0, Math.PI * 1.08, Math.PI * 1.92);
      ctx.strokeStyle = o;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = hair.accent.base;
      ctx.lineWidth = 1.85;
      ctx.stroke();
    });
  },
});

// 10. Heart-shaped cowlick (ahoge)
registerHairRenderer('heart_ahoge', {
  drawFront(ctx, skeleton, hair, palette) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (_rx, ry) => {
      // Twin looping hair strands forming a cute floating heart on the crown
      ctx.strokeStyle = o;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -ry + 1.0);
      ctx.bezierCurveTo(-4.8, -ry - 2.6, -4.4, -ry - 7.0, 0, -ry - 4.2);
      ctx.bezierCurveTo(4.4, -ry - 7.0, 4.8, -ry - 2.6, 0, -ry + 1.0);
      ctx.stroke();

      ctx.strokeStyle = hair.primary.base;
      ctx.lineWidth = 1.35;
      ctx.stroke();
    });
  },
});
