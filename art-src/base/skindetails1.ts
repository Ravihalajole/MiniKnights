// base/skinDetails.ts — Core Skin Extension Architecture + Batch 1 (Skins 1–10)

import type { SkinDef } from './catalog';
import type { CharacterPalette, ToneRamp } from './palette';
import type { Dir } from './pose';
import {
  OUTLINE_W,
  barrelPath,
  drawCelCapsule,
  drawCelEllipse,
  drawCelRoundedRect,
  eggPath,
  roundedRectPath,
} from './shapes';
import type { Skeleton } from './skeleton';

export interface DetailedSkinDef extends SkinDef {
  readonly patternId: string;
  readonly accent: ToneRamp;
  readonly secondary?: ToneRamp;
}

export interface SkinRenderer {
  /** Drawn clipped inside the torso barrel (after base cel shading, before outline/harness). */
  readonly drawTorso?: (
    ctx: CanvasRenderingContext2D,
    skeleton: Skeleton,
    skin: DetailedSkinDef,
    palette: CharacterPalette,
    dir: Dir
  ) => void;
  /** Drawn clipped inside the head egg (after base cel shading, before face/headwear). */
  readonly drawHead?: (
    ctx: CanvasRenderingContext2D,
    skeleton: Skeleton,
    skin: DetailedSkinDef,
    palette: CharacterPalette,
    dir: Dir
  ) => void;
  /** Drawn unclipped over the head (hoods, ears, antennae, stems, collars). */
  readonly drawHeadOverlay?: (
    ctx: CanvasRenderingContext2D,
    skeleton: Skeleton,
    skin: DetailedSkinDef,
    palette: CharacterPalette,
    dir: Dir
  ) => void;
  /** Drawn unclipped over the torso (zippers, collars, fleece cuffs, buttons). */
  readonly drawTorsoOverlay?: (
    ctx: CanvasRenderingContext2D,
    skeleton: Skeleton,
    skin: DetailedSkinDef,
    palette: CharacterPalette,
    dir: Dir
  ) => void;
  /** Drawn behind torso (tails, mini wings, hood drapes). */
  readonly drawBackOverlay?: (
    ctx: CanvasRenderingContext2D,
    skeleton: Skeleton,
    skin: DetailedSkinDef,
    palette: CharacterPalette,
    dir: Dir
  ) => void;
}

const SKIN_RENDERERS = new Map<string, SkinRenderer>();

export function registerSkinRenderer(patternId: string, renderer: SkinRenderer): void {
  SKIN_RENDERERS.set(patternId, renderer);
}

export function getSkinRenderer(patternId: string): SkinRenderer | undefined {
  return SKIN_RENDERERS.get(patternId);
}

// ============================================================================
// SHARED DETERMINISTIC VECTOR HELPERS
// ============================================================================

function withTorsoClip(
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

function withHeadClip(
  ctx: CanvasRenderingContext2D,
  skeleton: Skeleton,
  fn: (rx: number, ry: number) => void
): void {
  ctx.save();
  ctx.translate(skeleton.headCenter.x, skeleton.headCenter.y);
  ctx.rotate(skeleton.headTilt);
  eggPath(ctx, 0, 0, skeleton.headRx, skeleton.headRy);
  ctx.clip();
  fn(skeleton.headRx, skeleton.headRy);
  ctx.restore();
}

function drawMiniStrawberry(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  berryColor: string,
  leafColor: string,
  seedColor: string,
  outline: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Plump heart-berry body
  ctx.beginPath();
  ctx.moveTo(0, -2.0);
  ctx.bezierCurveTo(2.4, -2.2, 2.5, 0.8, 0, 2.6);
  ctx.bezierCurveTo(-2.5, 0.8, -2.4, -2.2, 0, -2.0);
  ctx.closePath();
  ctx.fillStyle = berryColor;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 0.55;
  ctx.stroke();

  // Tiny pale seeds
  ctx.fillStyle = seedColor;
  ctx.beginPath();
  ctx.arc(-0.7, -0.3, 0.28, 0, Math.PI * 2);
  ctx.arc(0.7, -0.2, 0.28, 0, Math.PI * 2);
  ctx.arc(0, 0.9, 0.28, 0, Math.PI * 2);
  ctx.fill();

  // 3-leaf green calyx
  ctx.fillStyle = leafColor;
  ctx.beginPath();
  ctx.ellipse(-0.9, -2.0, 1.0, 0.45, -0.3, 0, Math.PI * 2);
  ctx.ellipse(0.9, -2.0, 1.0, 0.45, 0.3, 0, Math.PI * 2);
  ctx.ellipse(0, -2.3, 0.55, 0.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSakuraFlower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  petalColor: string,
  innerColor: string,
  centerColor: string,
  rot: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  for (let i = 0; i < 5; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-radius * 0.55, -radius * 0.45, -radius * 0.48, -radius * 1.05, -radius * 0.1, -radius * 0.96);
    ctx.lineTo(0, -radius * 0.78);
    ctx.lineTo(radius * 0.1, -radius * 0.96);
    ctx.bezierCurveTo(radius * 0.48, -radius * 1.05, radius * 0.55, -radius * 0.45, 0, 0);
    ctx.closePath();
    ctx.fillStyle = petalColor;
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
  ctx.fillStyle = innerColor;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.18, 0, Math.PI * 2);
  ctx.fillStyle = centerColor;
  ctx.fill();
  ctx.restore();
}

function drawCloudPuff(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  fill: string,
  shadow: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.ellipse(0, 1.1, 4.4, 1.4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(-2.4, 0.2, 1.7, 0, Math.PI * 2);
  ctx.arc(-0.4, -0.7, 2.2, 0, Math.PI * 2);
  ctx.arc(2.0, 0.1, 1.8, 0, Math.PI * 2);
  ctx.ellipse(0, 0.7, 3.8, 1.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.quadraticCurveTo(0, 0, 0, r);
  ctx.quadraticCurveTo(0, 0, -r, 0);
  ctx.quadraticCurveTo(0, 0, 0, -r);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

// ============================================================================
// BATCH 1 CATALOG (SKINS 1–10)
// ============================================================================

export const SKINS_BATCH_1: readonly DetailedSkinDef[] = [
  {
    id: 101,
    name: 'Strawberry Milk',
    rarity: 'rare',
    unlockLevel: 3,
    patternId: 'strawberry_milk',
    body: { base: '#fbd3df', shadow: '#ebb0c3', light: '#fff0f5' },
    outline: '#5e2c3e',
    accent: { base: '#e84d6a', shadow: '#bf324e', light: '#ff7a92' },
    secondary: { base: '#6ab868', shadow: '#4a8f49', light: '#93d991' },
  },
  {
    id: 102,
    name: 'Frog Onesie',
    rarity: 'rare',
    unlockLevel: 4,
    patternId: 'frog_onesie',
    body: { base: '#7ec96b', shadow: '#5aa349', light: '#a7e695' },
    outline: '#244021',
    accent: { base: '#f5f0d5', shadow: '#d9d1b0', light: '#fffdf0' },
    secondary: { base: '#f29ea9', shadow: '#d47986', light: '#ffc2ca' },
  },
  {
    id: 103,
    name: 'Knitted Plushie',
    rarity: 'rare',
    unlockLevel: 5,
    patternId: 'knitted_plushie',
    body: { base: '#e8d8c3', shadow: '#ccb79d', light: '#f7ede0' },
    outline: '#4f3d2d',
    accent: { base: '#c97b63', shadow: '#a35a43', light: '#e39b84' },
    secondary: { base: '#8fa89b', shadow: '#6b8577', light: '#b2c9bd' },
  },
  {
    id: 104,
    name: 'Calico Cat',
    rarity: 'common',
    unlockLevel: 2,
    patternId: 'calico_cat',
    body: { base: '#f7f2e8', shadow: '#dfd6c5', light: '#ffffff' },
    outline: '#362923',
    accent: { base: '#e38c49', shadow: '#bd6a2d', light: '#f7ab6d' },
    secondary: { base: '#4a403d', shadow: '#302826', light: '#695c58' },
  },
  {
    id: 105,
    name: 'Pastel Sunset Cloud',
    rarity: 'epic',
    unlockLevel: 10,
    patternId: 'pastel_sunset',
    body: { base: '#f7b7c6', shadow: '#d991a7', light: '#ffe0e8' },
    outline: '#423154',
    accent: { base: '#a59ce0', shadow: '#7f75bd', light: '#cbc4f5' },
    secondary: { base: '#ffd49c', shadow: '#e0b072', light: '#ffebc9' },
  },
  {
    id: 106,
    name: 'Fuzzy Bumblebee',
    rarity: 'rare',
    unlockLevel: 6,
    patternId: 'bumblebee',
    body: { base: '#f7cf4d', shadow: '#d4a82a', light: '#ffe885' },
    outline: '#2b241d',
    accent: { base: '#38302c', shadow: '#211b18', light: '#574c47' },
    secondary: { base: '#e3f4ff', shadow: '#b5d9f0', light: '#ffffff' },
  },
  {
    id: 107,
    name: 'Peach Fuzz',
    rarity: 'common',
    unlockLevel: 3,
    patternId: 'peach_fuzz',
    body: { base: '#ffbfa0', shadow: '#e39676', light: '#ffe0cf' },
    outline: '#593026',
    accent: { base: '#f78d99', shadow: '#d46875', light: '#ffb3bc' },
    secondary: { base: '#79bd6a', shadow: '#559647', light: '#a3de95' },
  },
  {
    id: 108,
    name: 'Teddy Bear Fleece',
    rarity: 'rare',
    unlockLevel: 7,
    patternId: 'teddy_fleece',
    body: { base: '#ba8456', shadow: '#946238', light: '#d6a274' },
    outline: '#3b2414',
    accent: { base: '#ebd4b5', shadow: '#cbb08e', light: '#faecd7' },
    secondary: { base: '#d96c6c', shadow: '#b04a4a', light: '#f29191' },
  },
  {
    id: 109,
    name: 'Bunny Pajama',
    rarity: 'rare',
    unlockLevel: 8,
    patternId: 'bunny_pajama',
    body: { base: '#c2dcf5', shadow: '#9bbad9', light: '#e3f1ff' },
    outline: '#31445c',
    accent: { base: '#f7c1d0', shadow: '#d99bae', light: '#ffe0e9' },
    secondary: { base: '#ffffff', shadow: '#dbe6f2', light: '#ffffff' },
  },
  {
    id: 110,
    name: 'Sakura Blossom',
    rarity: 'epic',
    unlockLevel: 11,
    patternId: 'sakura_blossom',
    body: { base: '#fce4ec', shadow: '#e3c1cd', light: '#fff5f8' },
    outline: '#4a2b36',
    accent: { base: '#f59cb6', shadow: '#d47491', light: '#ffc2d4' },
    secondary: { base: '#6e4944', shadow: '#4d302c', light: '#8f645e' },
  },
];

// ============================================================================
// BATCH 1 RENDERERS (SKINS 1–10)
// ============================================================================

// 1. Strawberry Milk (pastel pink with berry spots + creamy milk drip)
registerSkinRenderer('strawberry_milk', {
  drawTorso(ctx, skeleton, skin, palette, dir) {
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      // Creamy white milk-foam collar drip at top of torso
      ctx.beginPath();
      ctx.moveTo(cx - rx - 2, topY - 1);
      ctx.lineTo(cx + rx + 2, topY - 1);
      ctx.lineTo(cx + rx + 2, topY + 3.2);
      ctx.quadraticCurveTo(cx + 3.8, topY + 5.6, cx + 2.0, topY + 3.0);
      ctx.quadraticCurveTo(cx, topY + 5.8, cx - 2.2, topY + 3.1);
      ctx.quadraticCurveTo(cx - 4.4, topY + 4.8, cx - rx - 2, topY + 2.8);
      ctx.closePath();
      ctx.fillStyle = '#fff7fa';
      ctx.fill();

      // Soft pink milk swirl band near bottom
      ctx.beginPath();
      ctx.ellipse(cx, botY - 1.2, rx * 1.05, 3.0, 0, 0, Math.PI * 2);
      ctx.fillStyle = skin.body.shadow;
      ctx.fill();

      const leaf = skin.secondary?.base ?? '#6ab868';
      if (dir === 'side') {
        drawMiniStrawberry(ctx, cx + 1.8, topY + 7.2, 0.72, skin.accent.base, leaf, '#fff3d1', palette.outline);
        drawMiniStrawberry(ctx, cx - 2.4, topY + 10.6, 0.62, skin.accent.base, leaf, '#fff3d1', palette.outline);
      } else {
        drawMiniStrawberry(ctx, cx - 3.2, topY + 7.0, 0.7, skin.accent.base, leaf, '#fff3d1', palette.outline);
        drawMiniStrawberry(ctx, cx + 3.3, topY + 8.8, 0.72, skin.accent.base, leaf, '#fff3d1', palette.outline);
        drawMiniStrawberry(ctx, cx - 0.6, topY + 11.4, 0.6, skin.accent.base, leaf, '#fff3d1', palette.outline);
      }
    });
  },
  drawHead(ctx, skeleton, skin, palette, dir) {
    withHeadClip(ctx, skeleton, (rx, ry) => {
      // Creamy milk crown drip on top of head
      ctx.beginPath();
      ctx.moveTo(-rx - 2, -ry - 1);
      ctx.lineTo(rx + 2, -ry - 1);
      ctx.lineTo(rx + 2, -ry + 4.4);
      ctx.quadraticCurveTo(6.2, -ry + 7.2, 3.4, -ry + 4.2);
      ctx.quadraticCurveTo(0.4, -ry + 7.8, -2.8, -ry + 4.4);
      ctx.quadraticCurveTo(-6.2, -ry + 6.8, -rx - 2, -ry + 4.2);
      ctx.closePath();
      ctx.fillStyle = '#fff7fa';
      ctx.fill();

      // Strawberry spots on cheeks/temples
      const leaf = skin.secondary?.base ?? '#6ab868';
      if (dir === 'side') {
        drawMiniStrawberry(ctx, -3.5, 1.5, 0.78, skin.accent.base, leaf, '#fff3d1', palette.outline);
        drawMiniStrawberry(ctx, 2.4, -3.5, 0.62, skin.accent.base, leaf, '#fff3d1', palette.outline);
      } else {
        drawMiniStrawberry(ctx, -6.4, 2.2, 0.7, skin.accent.base, leaf, '#fff3d1', palette.outline);
        drawMiniStrawberry(ctx, 6.2, -1.6, 0.68, skin.accent.base, leaf, '#fff3d1', palette.outline);
        if (dir === 'up') {
          drawMiniStrawberry(ctx, 0.2, 2.4, 0.78, skin.accent.base, leaf, '#fff3d1', palette.outline);
        }
      }
    });
  },
});

// 2. Frog Onesie with Hood
registerSkinRenderer('frog_onesie', {
  drawTorso(ctx, skeleton, skin, palette, dir) {
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      if (dir === 'up') {
        // Little dark-green dorsal frog spots on the back
        ctx.fillStyle = skin.body.shadow;
        ctx.beginPath();
        ctx.ellipse(cx - 2.6, topY + 5.5, 1.5, 1.2, 0.2, 0, Math.PI * 2);
        ctx.ellipse(cx + 2.4, topY + 8.4, 1.7, 1.3, -0.2, 0, Math.PI * 2);
        ctx.fill();
        return;
      }
      // Cream oval frog belly patch
      const bx = dir === 'side' ? cx + 3.0 : cx;
      const brx = dir === 'side' ? 3.8 : rx * 0.64;
      ctx.beginPath();
      ctx.ellipse(bx, (topY + botY) * 0.5 + 1.0, brx, 5.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = skin.accent.base;
      ctx.fill();
      ctx.strokeStyle = palette.outline;
      ctx.lineWidth = 0.75;
      ctx.stroke();

      // Subtle plush quilt stitch marks on belly
      ctx.strokeStyle = skin.accent.shadow;
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(bx - brx * 0.5, topY + 6.4);
      ctx.lineTo(bx + brx * 0.5, topY + 6.4);
      ctx.moveTo(bx - brx * 0.45, topY + 9.2);
      ctx.lineTo(bx + brx * 0.45, topY + 9.2);
      ctx.stroke();
    });
  },
  drawTorsoOverlay(ctx, skeleton, _skin, palette, dir) {
    if (dir !== 'down') {
      return;
    }
    // Onesie front zipper pull tab near neckline
    const cx = skeleton.torsoCenter.x;
    const ny = skeleton.torsoTop.y + 2.2;
    ctx.save();
    ctx.strokeStyle = palette.outline;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(cx, ny - 1.4);
    ctx.lineTo(cx, ny + 1.4);
    ctx.stroke();
    drawCelEllipse(ctx, cx, ny + 1.8, 0.9, 1.1, palette.metal, palette.outline, 0.65);
    ctx.restore();
  },
  drawHead(ctx, skeleton, skin, palette, dir) {
    withHeadClip(ctx, skeleton, (rx, ry) => {
      if (dir === 'up') {
        // Back of hood seam line
        ctx.strokeStyle = skin.body.shadow;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(0, -ry);
        ctx.lineTo(0, ry);
        ctx.stroke();
        return;
      }
      // Hood face-cutout ring (subtle warm inner shadow showing it's a onesie hood)
      const ox = dir === 'side' ? 3.8 : 0;
      const frx = dir === 'side' ? 6.2 : rx * 0.76;
      const fry = ry * 0.72;
      ctx.beginPath();
      ctx.ellipse(ox, 1.4, frx, fry, 0, 0, Math.PI * 2);
      ctx.fillStyle = skin.accent.light;
      ctx.fill();
      ctx.strokeStyle = palette.outline;
      ctx.lineWidth = 0.95;
      ctx.stroke();

      // Rosy frog-hood cheek dots on the green hood rim
      ctx.fillStyle = skin.secondary?.base ?? '#f29ea9';
      if (dir === 'side') {
        ctx.beginPath();
        ctx.ellipse(-2.0, 2.2, 1.5, 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.ellipse(-rx * 0.78, 2.8, 1.5, 0.95, 0, 0, Math.PI * 2);
        ctx.ellipse(rx * 0.78, 2.8, 1.5, 0.95, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  },
  drawHeadOverlay(ctx, skeleton, skin, palette, dir) {
    // Bulging frog hood eyes perched on top of the head
    const { x: hx, y: hy } = skeleton.headCenter;
    const ry = skeleton.headRy;
    const o = palette.outline;
    const whiteRamp: ToneRamp = { base: '#ffffff', shadow: '#dce3db', light: '#ffffff' };

    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(skeleton.headTilt);

    if (dir === 'side') {
      drawCelEllipse(ctx, 2.2, -ry + 1.0, 3.3, 3.1, skin.body, o, 1.0);
      drawCelEllipse(ctx, 3.1, -ry + 1.0, 2.1, 2.1, whiteRamp, o, 0.75);
      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.arc(3.8, -ry + 1.0, 1.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(3.4, -ry + 0.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      for (let side = -1; side <= 1; side += 2) {
        const ex = side * 5.6;
        const ey = -ry + 1.1;
        drawCelEllipse(ctx, ex, ey, 3.3, 3.1, skin.body, o, 1.0);
        if (dir === 'down') {
          drawCelEllipse(ctx, ex, ey + 0.1, 2.1, 2.1, whiteRamp, o, 0.75);
          ctx.fillStyle = o;
          ctx.beginPath();
          ctx.arc(ex, ey + 0.2, 1.05, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(ex - 0.5, ey - 0.3, 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  },
});

// 3. Knitted Crochet / Plushie Texture
registerSkinRenderer('knitted_plushie', {
  drawTorso(ctx, skeleton, skin, palette) {
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      // Repeating knit V-stitch rows
      ctx.strokeStyle = skin.body.shadow;
      ctx.lineWidth = 0.7;
      ctx.lineCap = 'round';
      for (let y = topY + 2.0; y < botY; y += 2.6) {
        for (let x = cx - rx - 1; x <= cx + rx + 1; x += 2.8) {
          ctx.beginPath();
          ctx.moveTo(x - 0.9, y - 0.8);
          ctx.lineTo(x, y + 0.7);
          ctx.lineTo(x + 0.9, y - 0.8);
          ctx.stroke();
        }
      }
      // Cozy coral-yarn horizontal sweater stripe
      ctx.fillStyle = skin.accent.base;
      ctx.fillRect(cx - rx - 2, topY + 7.2, (rx + 2) * 2, 2.6);
      ctx.fillStyle = skin.secondary?.base ?? '#8fa89b';
      ctx.fillRect(cx - rx - 2, topY + 9.8, (rx + 2) * 2, 1.5);

      // Center whip-stitch seam
      ctx.strokeStyle = palette.outline;
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      for (let y = topY + 1.2; y < botY - 1; y += 2.2) {
        ctx.moveTo(cx - 0.9, y);
        ctx.lineTo(cx + 0.9, y + 0.6);
      }
      ctx.stroke();
    });
  },
  drawTorsoOverlay(ctx, skeleton, skin, palette, dir) {
    if (dir !== 'down') {
      return;
    }
    // Cute stitched plushie button on chest
    const cx = skeleton.torsoCenter.x + 2.8;
    const cy = skeleton.torsoTop.y + 4.4;
    drawCelEllipse(ctx, cx, cy, 1.6, 1.6, skin.accent, palette.outline, 0.8);
    ctx.strokeStyle = palette.outline;
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.moveTo(cx - 0.5, cy - 0.5);
    ctx.lineTo(cx + 0.5, cy + 0.5);
    ctx.moveTo(cx + 0.5, cy - 0.5);
    ctx.lineTo(cx - 0.5, cy + 0.5);
    ctx.stroke();
  },
  drawHead(ctx, skeleton, skin, palette) {
    withHeadClip(ctx, skeleton, (rx, ry) => {
      // Concentric curved crochet rows across head
      ctx.strokeStyle = skin.body.shadow;
      ctx.lineWidth = 0.68;
      ctx.lineCap = 'round';
      for (let y = -ry + 2.4; y < ry; y += 2.6) {
        for (let x = -rx; x <= rx; x += 3.0) {
          ctx.beginPath();
          ctx.moveTo(x - 0.95, y - 0.7);
          ctx.lineTo(x, y + 0.75);
          ctx.lineTo(x + 0.95, y - 0.7);
          ctx.stroke();
        }
      }
      // Stitched patchwork square on upper-right forehead
      ctx.save();
      ctx.translate(4.6, -4.4);
      ctx.rotate(0.22);
      roundedRectPath(ctx, -2.5, -2.0, 5.0, 4.0, 0.9);
      ctx.fillStyle = skin.accent.base;
      ctx.fill();
      ctx.strokeStyle = palette.outline;
      ctx.lineWidth = 0.65;
      ctx.stroke();
      ctx.restore();
    });
  },
});

// 4. Calico Cat Spots
registerSkinRenderer('calico_cat', {
  drawTorso(ctx, skeleton, skin, _palette, dir) {
    const dark = skin.secondary ?? skin.accent;
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      // Ginger organic patch
      ctx.beginPath();
      ctx.ellipse(cx - rx * 0.52, topY + 4.4, 4.4, 3.6, 0.35, 0, Math.PI * 2);
      ctx.fillStyle = skin.accent.base;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx - rx * 0.35, topY + 5.2, 2.8, 2.2, 0.2, 0, Math.PI * 2);
      ctx.fillStyle = skin.accent.shadow;
      ctx.fill();

      // Espresso-charcoal patch on opposite hip
      ctx.beginPath();
      ctx.ellipse(cx + rx * 0.56, botY - 3.6, 4.6, 3.8, -0.3, 0, Math.PI * 2);
      ctx.fillStyle = dark.base;
      ctx.fill();

      if (dir === 'up') {
        ctx.beginPath();
        ctx.ellipse(cx + 1.0, topY + 4.8, 3.6, 2.8, 0.15, 0, Math.PI * 2);
        ctx.fillStyle = skin.accent.base;
        ctx.fill();
      }
    });
  },
  drawHead(ctx, skeleton, skin, _palette, dir) {
    const dark = skin.secondary ?? skin.accent;
    withHeadClip(ctx, skeleton, (rx, ry) => {
      if (dir === 'side') {
        ctx.beginPath();
        ctx.ellipse(-4.6, -3.6, 5.4, 4.6, -0.25, 0, Math.PI * 2);
        ctx.fillStyle = skin.accent.base;
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(-5.8, 4.2, 4.2, 3.6, 0.2, 0, Math.PI * 2);
        ctx.fillStyle = dark.base;
        ctx.fill();
      } else {
        // Classic asymmetric calico mask: ginger over left ear/brow, charcoal over right cheek/temple
        ctx.beginPath();
        ctx.ellipse(-rx * 0.52, -ry * 0.42, 6.2, 5.2, -0.3, 0, Math.PI * 2);
        ctx.fillStyle = skin.accent.base;
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(rx * 0.58, -ry * 0.28, 5.6, 4.8, 0.35, 0, Math.PI * 2);
        ctx.fillStyle = dark.base;
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(-rx * 0.68, ry * 0.36, 3.6, 3.0, 0.2, 0, Math.PI * 2);
        ctx.fillStyle = dark.base;
        ctx.fill();
      }
    });
  },
  drawHeadOverlay(ctx, skeleton, skin, palette, dir) {
    // Cute triangular calico cat ears (left ginger, right charcoal)
    const { x: hx, y: hy } = skeleton.headCenter;
    const ry = skeleton.headRy;
    const o = palette.outline;
    const dark = skin.secondary ?? skin.accent;

    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(skeleton.headTilt);

    const drawEar = (ex: number, ey: number, flip: number, fill: string): void => {
      ctx.save();
      ctx.translate(ex, ey);
      ctx.beginPath();
      ctx.moveTo(-2.6 * flip, 2.0);
      ctx.quadraticCurveTo(-2.0 * flip, -3.0, 0.4 * flip, -3.2);
      ctx.quadraticCurveTo(2.4 * flip, -1.0, 2.2 * flip, 2.2);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = o;
      ctx.lineWidth = 1.0;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Inner pink ear
      ctx.beginPath();
      ctx.moveTo(-1.1 * flip, 1.3);
      ctx.lineTo(0.2 * flip, -1.6);
      ctx.lineTo(1.1 * flip, 1.4);
      ctx.closePath();
      ctx.fillStyle = '#f5b5be';
      ctx.fill();
      ctx.restore();
    };

    if (dir === 'side') {
      drawEar(-1.4, -ry + 1.2, 1, skin.accent.base);
    } else {
      drawEar(-6.8, -ry + 1.6, 1, skin.accent.base);
      drawEar(6.8, -ry + 1.6, -1, dark.base);
    }
    ctx.restore();
  },
  drawBackOverlay(ctx, skeleton, skin, palette, dir) {
    // Curled calico cat tail behind torso
    const ax = skeleton.backAnchor.x;
    const ay = skeleton.torsoBottom.y - 1.5;
    const o = palette.outline;
    ctx.save();
    if (dir === 'side') {
      drawCelCapsule(ctx, ax + 2.0, ay, ax - 4.4, ay - 3.8, 1.5, skin.accent, o, 0.95);
      drawCelEllipse(ctx, ax - 4.8, ay - 4.2, 1.6, 1.6, skin.secondary ?? skin.accent, o, 0.9);
    } else if (dir === 'up') {
      drawCelCapsule(ctx, ax, ay, ax + 5.8, ay - 3.6, 1.45, skin.accent, o, 0.95);
      drawCelEllipse(ctx, ax + 6.2, ay - 4.0, 1.5, 1.5, skin.secondary ?? skin.accent, o, 0.9);
    }
    ctx.restore();
  },
});

// 5. Pastel Cloud & Sunset Gradient (soft cel-layered twilight bands + fluffy clouds + stars)
registerSkinRenderer('pastel_sunset', {
  drawTorso(ctx, skeleton, skin) {
    const dusk = skin.accent;
    const gold = skin.secondary ?? skin.body;
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      const h = botY - topY;
      // Stepped cel sky bands (smooth vector, no banding noise)
      ctx.fillStyle = dusk.base;
      ctx.fillRect(cx - rx - 2, topY - 1, (rx + 2) * 2, h * 0.34);
      ctx.fillStyle = skin.body.base;
      ctx.fillRect(cx - rx - 2, topY + h * 0.32, (rx + 2) * 2, h * 0.34);
      ctx.fillStyle = gold.base;
      ctx.fillRect(cx - rx - 2, topY + h * 0.64, (rx + 2) * 2, h * 0.42);

      // Drifting pastel clouds
      drawCloudPuff(ctx, cx - 2.6, topY + h * 0.56, 0.72, '#fff7fb', '#f0cad8');
      drawCloudPuff(ctx, cx + 3.4, topY + h * 0.76, 0.62, '#fff7fb', '#f0cad8');
      drawFourPointStar(ctx, cx + 2.8, topY + 2.8, 1.4, '#fffbe0');
    });
  },
  drawHead(ctx, skeleton, skin) {
    const dusk = skin.accent;
    const gold = skin.secondary ?? skin.body;
    withHeadClip(ctx, skeleton, (rx, ry) => {
      ctx.fillStyle = dusk.base;
      ctx.fillRect(-rx - 2, -ry - 1, (rx + 2) * 2, ry * 0.78);
      ctx.fillStyle = skin.body.base;
      ctx.fillRect(-rx - 2, -ry * 0.24, (rx + 2) * 2, ry * 0.68);
      ctx.fillStyle = gold.base;
      ctx.fillRect(-rx - 2, ry * 0.42, (rx + 2) * 2, ry * 0.68);

      // Glowing pastel crescent & stars in upper twilight sky
      drawFourPointStar(ctx, -4.6, -5.2, 1.7, '#fffbe0');
      drawFourPointStar(ctx, 5.0, -4.0, 1.2, '#fffbe0');
      drawFourPointStar(ctx, 1.2, -6.8, 1.0, '#ffffff');

      // Soft lower clouds
      drawCloudPuff(ctx, -4.8, 4.4, 0.88, '#fff7fb', '#f2cddb');
      drawCloudPuff(ctx, 5.2, 5.2, 0.78, '#fff7fb', '#f2cddb');
    });
  },
});

// 6. Fuzzy Bumblebee Stripes
registerSkinRenderer('bumblebee', {
  drawTorso(ctx, skeleton, skin) {
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      const h = botY - topY;
      // Bold curved charcoal bee stripes
      ctx.fillStyle = skin.accent.base;
      for (let i = 0; i < 3; i += 1) {
        const sy = topY + 2.2 + i * (h * 0.31);
        ctx.beginPath();
        ctx.ellipse(cx, sy + 1.0, rx + 2.5, 1.9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle fuzz highlight tufts on stripe edges
      ctx.fillStyle = skin.body.light;
      ctx.beginPath();
      ctx.arc(cx - 3.0, topY + 4.8, 0.9, 0, Math.PI * 2);
      ctx.arc(cx + 2.5, topY + 9.2, 0.9, 0, Math.PI * 2);
      ctx.fill();
    });
  },
  drawHead(ctx, skeleton, skin) {
    withHeadClip(ctx, skeleton, (rx, ry) => {
      // Fuzzy charcoal bee cap stripe across the crown of the head
      ctx.fillStyle = skin.accent.base;
      ctx.beginPath();
      ctx.ellipse(0, -ry + 2.2, rx * 1.05, 4.4, 0, 0, Math.PI * 2);
      ctx.fill();
      // Scalloped fuzz fringe along the cap border
      for (let x = -8; x <= 8; x += 3.2) {
        ctx.beginPath();
        ctx.arc(x, -ry + 5.8, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  },
  drawHeadOverlay(ctx, skeleton, skin, palette, dir) {
    // Bouncy curved bee antennae on top of head
    const { x: hx, y: hy } = skeleton.headCenter;
    const ry = skeleton.headRy;
    const o = palette.outline;

    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(skeleton.headTilt);
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.05;
    ctx.lineCap = 'round';

    if (dir === 'side') {
      ctx.beginPath();
      ctx.moveTo(1.2, -ry + 0.6);
      ctx.quadraticCurveTo(3.8, -ry - 3.6, 6.2, -ry - 2.6);
      ctx.stroke();
      drawCelEllipse(ctx, 6.4, -ry - 2.5, 1.4, 1.4, skin.body, o, 0.85);
    } else {
      for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.moveTo(side * 3.0, -ry + 0.6);
        ctx.quadraticCurveTo(side * 5.2, -ry - 3.4, side * 6.8, -ry - 2.2);
        ctx.stroke();
        drawCelEllipse(ctx, side * 7.0, -ry - 2.2, 1.35, 1.35, skin.body, o, 0.85);
      }
    }
    ctx.restore();
  },
  drawBackOverlay(ctx, skeleton, skin, palette, dir) {
    // Cute small rounded bee wings behind shoulders
    const wingRamp = skin.secondary ?? { base: '#e3f4ff', shadow: '#b5d9f0', light: '#ffffff' };
    const { x: ax, y: ay } = skeleton.backAnchor;
    const o = palette.outline;
    const buzz = skeleton.state === 'walk' && skeleton.frame % 2 === 1 ? 0.14 : -0.06;

    ctx.save();
    if (dir === 'side') {
      drawCelEllipse(ctx, ax - 1.6, ay - 2.2, 3.6, 2.0, wingRamp, o, 0.9, -0.35 + buzz);
    } else {
      drawCelEllipse(ctx, ax - 7.6, ay - 2.0, 3.6, 2.0, wingRamp, o, 0.9, -0.25 - buzz);
      drawCelEllipse(ctx, ax + 7.6, ay - 2.0, 3.6, 2.0, wingRamp, o, 0.9, 0.25 + buzz);
    }
    ctx.restore();
  },
});

// 7. Peach Fuzz Pastel Gradient
registerSkinRenderer('peach_fuzz', {
  drawTorso(ctx, skeleton, skin) {
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      const h = botY - topY;
      // Soft velvety apricot -> peach -> rosy-pink cel bands
      ctx.fillStyle = skin.body.light;
      ctx.fillRect(cx - rx - 2, topY - 1, (rx + 2) * 2, h * 0.36);
      ctx.fillStyle = skin.body.base;
      ctx.fillRect(cx - rx - 2, topY + h * 0.34, (rx + 2) * 2, h * 0.34);
      ctx.fillStyle = skin.accent.base;
      ctx.beginPath();
      ctx.ellipse(cx, botY + 0.5, rx * 1.15, h * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();

      // Velvety rim highlight
      ctx.beginPath();
      ctx.ellipse(cx - rx * 0.42, topY + 3.6, 2.2, 3.2, -0.25, 0, Math.PI * 2);
      ctx.fillStyle = '#fff5ed';
      ctx.fill();
    });
  },
  drawHead(ctx, skeleton, skin) {
    withHeadClip(ctx, skeleton, (rx, ry) => {
      // Soft peach-blush gradient bands
      ctx.fillStyle = skin.body.light;
      ctx.fillRect(-rx - 2, -ry - 1, (rx + 2) * 2, ry * 0.72);
      ctx.fillStyle = skin.accent.base;
      ctx.beginPath();
      ctx.ellipse(0, ry * 0.85, rx * 1.12, ry * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      // Glossy peach dew highlight
      ctx.beginPath();
      ctx.ellipse(-rx * 0.44, -ry * 0.38, 2.8, 1.7, -0.45, 0, Math.PI * 2);
      ctx.fillStyle = '#fff7f0';
      ctx.fill();
    });
  },
  drawHeadOverlay(ctx, skeleton, skin, palette) {
    // Little peach stem + green leaf sprouting from the crown
    const { x: hx, y: hy } = skeleton.headCenter;
    const ry = skeleton.headRy;
    const o = palette.outline;
    const leaf = skin.secondary ?? { base: '#79bd6a', shadow: '#559647', light: '#a3de95' };

    ctx.save();
    ctx.translate(hx, hy - ry);
    ctx.rotate(skeleton.headTilt);

    ctx.strokeStyle = o;
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 1.2);
    ctx.quadraticCurveTo(-0.4, -1.8, 0.8, -2.8);
    ctx.stroke();

    drawCelEllipse(ctx, 3.4, -1.5, 3.0, 1.45, leaf, o, 0.85, -0.35);
    ctx.restore();
  },
});

// 8. Cozy Teddy Bear Fleece
registerSkinRenderer('teddy_fleece', {
  drawTorso(ctx, skeleton, skin, palette, dir) {
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      // Soft sherpa fleece curl arcs across body
      ctx.strokeStyle = skin.body.shadow;
      ctx.lineWidth = 0.75;
      for (let y = topY + 2.4; y < botY - 1; y += 3.2) {
        for (let x = cx - rx; x <= cx + rx; x += 3.6) {
          ctx.beginPath();
          ctx.arc(x, y, 1.2, 0.15 * Math.PI, 0.9 * Math.PI);
          ctx.stroke();
        }
      }
      if (dir !== 'up') {
        const bx = dir === 'side' ? cx + 2.8 : cx;
        const brx = dir === 'side' ? 3.5 : rx * 0.62;
        ctx.beginPath();
        ctx.ellipse(bx, (topY + botY) * 0.5 + 1.0, brx, 4.9, 0, 0, Math.PI * 2);
        ctx.fillStyle = skin.accent.base;
        ctx.fill();
        ctx.strokeStyle = palette.outline;
        ctx.lineWidth = 0.75;
        ctx.stroke();

        // Tiny stitched heart patch on chest
        if (dir === 'down') {
          const hy = topY + 6.4;
          ctx.fillStyle = skin.secondary?.base ?? '#d96c6c';
          ctx.beginPath();
          ctx.arc(bx - 0.9, hy, 1.0, 0, Math.PI * 2);
          ctx.arc(bx + 0.9, hy, 1.0, 0, Math.PI * 2);
          ctx.moveTo(bx - 1.8, hy + 0.3);
          ctx.lineTo(bx, hy + 2.4);
          ctx.lineTo(bx + 1.8, hy + 0.3);
          ctx.fill();
        }
      }
    });
  },
  drawHead(ctx, skeleton, skin) {
    withHeadClip(ctx, skeleton, (rx, ry) => {
      // Sherpa fleece texture curls
      ctx.strokeStyle = skin.body.shadow;
      ctx.lineWidth = 0.7;
      for (let y = -ry + 3.0; y < ry - 2; y += 3.4) {
        for (let x = -rx + 2; x <= rx - 2; x += 4.0) {
          ctx.beginPath();
          ctx.arc(x, y, 1.25, 0.1 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
        }
      }
    });
  },
  drawHeadOverlay(ctx, skeleton, skin, palette, dir) {
    // Round plush teddy bear ears with cream inner ovals
    const { x: hx, y: hy } = skeleton.headCenter;
    const ry = skeleton.headRy;
    const o = palette.outline;

    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(skeleton.headTilt);

    if (dir === 'side') {
      drawCelEllipse(ctx, -1.8, -ry + 1.4, 3.0, 3.0, skin.body, o, 1.0);
      drawCelEllipse(ctx, -1.5, -ry + 1.6, 1.5, 1.5, skin.accent, o, 0.65);
    } else {
      for (let side = -1; side <= 1; side += 2) {
        drawCelEllipse(ctx, side * 7.4, -ry + 2.0, 3.1, 3.0, skin.body, o, 1.0);
        if (dir === 'down') {
          drawCelEllipse(ctx, side * 7.4, -ry + 2.2, 1.6, 1.5, skin.accent, o, 0.65);
        }
      }
    }
    ctx.restore();
  },
});

// 9. Bunny Pajama Set
registerSkinRenderer('bunny_pajama', {
  drawTorso(ctx, skeleton, skin) {
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      // Delicate white micro-polka dots
      ctx.fillStyle = '#ffffff';
      for (let row = 0; row < 4; row += 1) {
        const y = topY + 2.8 + row * 3.1;
        const offset = row % 2 === 0 ? 0 : 2.1;
        for (let x = cx - rx + 1.0 + offset; x <= cx + rx - 0.5; x += 4.2) {
          ctx.beginPath();
          ctx.arc(x, y, 0.82, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Subtle pajama hem cuff at bottom
      ctx.fillStyle = skin.accent.base;
      ctx.fillRect(cx - rx - 2, botY - 2.2, (rx + 2) * 2, 2.6);
    });
  },
  drawTorsoOverlay(ctx, skeleton, skin, palette, dir) {
    if (dir !== 'down') {
      return;
    }
    const cx = skeleton.torsoCenter.x;
    const topY = skeleton.torsoTop.y;
    const o = palette.outline;
    const whiteRamp = skin.secondary ?? { base: '#ffffff', shadow: '#dbe6f2', light: '#ffffff' };

    // Peter Pan rounded pajama collar
    drawCelEllipse(ctx, cx - 2.8, topY + 1.4, 2.7, 1.5, whiteRamp, o, 0.8, 0.25);
    drawCelEllipse(ctx, cx + 2.8, topY + 1.4, 2.7, 1.5, whiteRamp, o, 0.8, -0.25);

    // Three tiny pearlescent pajama buttons
    for (let i = 0; i < 3; i += 1) {
      drawCelEllipse(ctx, cx, topY + 4.4 + i * 2.9, 0.85, 0.85, skin.accent, o, 0.65);
    }
  },
  drawHeadOverlay(ctx, skeleton, skin, palette, dir) {
    // Long cute bunny pajama ears (one upright, one softly flopped)
    const { x: hx, y: hy } = skeleton.headCenter;
    const ry = skeleton.headRy;
    const o = palette.outline;

    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(skeleton.headTilt);

    if (dir === 'side') {
      // Swept-back bunny ear
      drawCelEllipse(ctx, -4.6, -ry + 0.6, 2.1, 4.6, skin.body, o, 0.95, -0.78);
      drawCelEllipse(ctx, -4.4, -ry + 0.8, 1.0, 3.0, skin.accent, o, 0.55, -0.78);
    } else {
      // Left ear upright-tilted
      drawCelEllipse(ctx, -5.6, -ry - 0.6, 2.1, 4.4, skin.body, o, 0.95, -0.22);
      if (dir === 'down') {
        drawCelEllipse(ctx, -5.6, -ry - 0.4, 1.0, 2.9, skin.accent, o, 0.55, -0.22);
      }
      // Right ear playfully flopped outward
      drawCelEllipse(ctx, 7.2, -ry + 0.6, 2.1, 4.2, skin.body, o, 0.95, 0.68);
      if (dir === 'down') {
        drawCelEllipse(ctx, 7.2, -ry + 0.8, 1.0, 2.7, skin.accent, o, 0.55, 0.68);
      }
    }
    ctx.restore();
  },
  drawBackOverlay(ctx, skeleton, skin, palette, dir) {
    // Fluffy white bunny cottontail
    if (dir === 'down') {
      return;
    }
    const whiteRamp = skin.secondary ?? { base: '#ffffff', shadow: '#dbe6f2', light: '#ffffff' };
    const tx = dir === 'side' ? skeleton.backAnchor.x + 0.4 : skeleton.torsoCenter.x;
    const ty = skeleton.torsoBottom.y - 2.2;
    drawCelEllipse(ctx, tx, ty, 2.5, 2.4, whiteRamp, palette.outline, 0.9);
  },
});

// 10. Sakura Blossom Pattern
registerSkinRenderer('sakura_blossom', {
  drawTorso(ctx, skeleton, skin) {
    const branch = skin.secondary?.base ?? '#6e4944';
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      // Sweeping dark cherry-blossom branch across the torso
      ctx.strokeStyle = branch;
      ctx.lineWidth = 1.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - rx - 1, topY + 9.8);
      ctx.quadraticCurveTo(cx - 1.0, topY + 6.8, cx + rx + 1, topY + 3.2);
      ctx.stroke();

      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(cx - 1.2, topY + 7.4);
      ctx.quadraticCurveTo(cx + 1.8, topY + 10.0, cx + 4.4, botY - 2.2);
      ctx.stroke();

      // Blossom clusters along the branch
      drawSakuraFlower(ctx, cx - 3.0, topY + 8.0, 2.4, skin.accent.base, skin.accent.shadow, '#ffe699', 0.2);
      drawSakuraFlower(ctx, cx + 1.6, topY + 5.6, 2.6, skin.accent.light, skin.accent.base, '#ffe699', 0.8);
      drawSakuraFlower(ctx, cx + 3.8, topY + 10.6, 2.0, skin.accent.base, skin.accent.shadow, '#ffe699', -0.4);
    });
  },
  drawHead(ctx, skeleton, skin, _palette, dir) {
    const branch = skin.secondary?.base ?? '#6e4944';
    withHeadClip(ctx, skeleton, (rx, ry) => {
      // Delicate branch curving across upper-right temple
      ctx.strokeStyle = branch;
      ctx.lineWidth = 1.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rx + 1, -ry * 0.15);
      ctx.quadraticCurveTo(rx * 0.4, -ry * 0.55, -rx * 0.15, -ry * 0.82);
      ctx.stroke();

      drawSakuraFlower(ctx, rx * 0.46, -ry * 0.44, 2.7, skin.accent.base, skin.accent.shadow, '#ffe699', 0.35);
      drawSakuraFlower(ctx, rx * 0.1, -ry * 0.68, 2.1, skin.accent.light, skin.accent.base, '#ffe699', -0.5);

      // Loose drifting petals
      ctx.fillStyle = skin.accent.base;
      ctx.beginPath();
      ctx.ellipse(-rx * 0.55, -ry * 0.32, 1.4, 0.75, -0.6, 0, Math.PI * 2);
      ctx.fill();
      if (dir === 'up') {
        drawSakuraFlower(ctx, -2.4, 1.8, 2.8, skin.accent.base, skin.accent.shadow, '#ffe699', 0.1);
      }
    });
  },
});
