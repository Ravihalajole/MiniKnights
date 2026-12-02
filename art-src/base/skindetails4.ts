// base/skinDetailsBatch4.ts — Batch 4 (Skins 31–33)

import {
  barrelPath,
  drawCelRoundedRect,
  eggPath,
  roundedRectPath,
} from './shapes';
import type { Skeleton } from './skeleton';
import { type DetailedSkinDef, registerSkinRenderer } from './skinDetails';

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

function drawMemeSticker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  kind: 'smiley' | 'fire' | 'stonks' | 'skull' | 'star',
  fill: string,
  accent: string,
  outline: string,
  rot: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  if (kind === 'smiley') {
    ctx.beginPath();
    ctx.arc(0, 0, 2.3, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 0.6;
    ctx.stroke();
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.arc(-0.75, -0.5, 0.35, 0, Math.PI * 2);
    ctx.arc(0.75, -0.5, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0.2, 1.0, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (kind === 'fire') {
    ctx.beginPath();
    ctx.moveTo(0, -2.6);
    ctx.quadraticCurveTo(2.4, -0.4, 1.5, 1.8);
    ctx.quadraticCurveTo(0, 2.7, -1.5, 1.8);
    ctx.quadraticCurveTo(-2.4, -0.4, 0, -2.6);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 0.55;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0.8, 0.85, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
  } else if (kind === 'stonks') {
    roundedRectPath(ctx, -2.6, -1.8, 5.2, 3.6, 0.6);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 0.55;
    ctx.stroke();
    ctx.strokeStyle = fill;
    ctx.lineWidth = 0.85;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-1.8, 1.0);
    ctx.lineTo(-0.4, 0.2);
    ctx.lineTo(0.4, 0.7);
    ctx.lineTo(1.8, -1.0);
    ctx.stroke();
  } else if (kind === 'skull') {
    ctx.beginPath();
    ctx.arc(0, -0.3, 1.9, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 0.55;
    ctx.stroke();
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.arc(-0.65, -0.4, 0.4, 0, Math.PI * 2);
    ctx.arc(0.65, -0.4, 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // 5-point comic burst star
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? 2.4 : 1.1;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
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
    ctx.lineWidth = 0.5;
    ctx.stroke();
  }

  ctx.restore();
}

// ============================================================================
// BATCH 4 CATALOG (SKINS 31–33)
// ============================================================================

export const SKINS_BATCH_4: readonly DetailedSkinDef[] = [
  {
    id: 131,
    name: 'Cyberpunk Wireframe',
    rarity: 'epic',
    unlockLevel: 15,
    patternId: 'cyber_wireframe',
    body: { base: '#191d2e', shadow: '#0d101c', light: '#28304d' },
    outline: '#3df5ff',
    accent: { base: '#3df5ff', shadow: '#1ab8c4', light: '#b3fcff' },
    secondary: { base: '#ff36ab', shadow: '#c4197c', light: '#ff8fd0' },
  },
  {
    id: 132,
    name: 'Meme-Collage Print',
    rarity: 'rare',
    unlockLevel: 9,
    patternId: 'meme_collage',
    body: { base: '#f2e8cf', shadow: '#d6c8a7', light: '#fff9eb' },
    outline: '#242029',
    accent: { base: '#ff595e', shadow: '#cf363b', light: '#ff8f92' },
    secondary: { base: '#ffca3a', shadow: '#d6a218', light: '#ffe28a' },
  },
  {
    id: 133,
    name: 'Clean Beige Tracksuit',
    rarity: 'common',
    unlockLevel: 3,
    patternId: 'beige_tracksuit',
    body: { base: '#dfd3c3', shadow: '#c2b39f', light: '#f2eae0' },
    outline: '#453c33',
    accent: { base: '#f7f3ed', shadow: '#d9d1c5', light: '#ffffff' },
    secondary: { base: '#9e8e7b', shadow: '#7a6c5b', light: '#bdad99' },
  },
];

// ============================================================================
// BATCH 4 RENDERERS (SKINS 31–33)
// ============================================================================

// 31. Cyberpunk Neon Wireframe
registerSkinRenderer('cyber_wireframe', {
  drawTorso(ctx, skeleton, skin) {
    const cyan = skin.accent.base;
    const magenta = skin.secondary?.base ?? '#ff36ab';
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      // Curved latitude grid lines
      ctx.strokeStyle = cyan;
      ctx.lineWidth = 0.65;
      for (let y = topY + 2.6; y < botY; y += 3.0) {
        ctx.beginPath();
        ctx.moveTo(cx - rx - 1, y);
        ctx.quadraticCurveTo(cx, y + 1.4, cx + rx + 1, y);
        ctx.stroke();
      }
      // Curved longitude ribs
      for (let i = -2; i <= 2; i += 1) {
        const ox = i * (rx * 0.42);
        ctx.beginPath();
        ctx.moveTo(cx + ox * 0.85, topY);
        ctx.quadraticCurveTo(cx + ox * 1.15, (topY + botY) * 0.5, cx + ox * 0.85, botY);
        ctx.stroke();
      }
      // Glowing neon-magenta core diamond on chest
      ctx.strokeStyle = magenta;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(cx, topY + 3.8);
      ctx.lineTo(cx + 2.6, topY + 6.8);
      ctx.lineTo(cx, topY + 9.8);
      ctx.lineTo(cx - 2.6, topY + 6.8);
      ctx.closePath();
      ctx.stroke();
    });
  },
  drawHead(ctx, skeleton, skin) {
    const cyan = skin.accent.base;
    const magenta = skin.secondary?.base ?? '#ff36ab';
    withHeadClip(ctx, skeleton, (rx, ry) => {
      // Spherical wireframe latitude rings
      ctx.strokeStyle = cyan;
      ctx.lineWidth = 0.65;
      for (let y = -ry + 3.4; y < ry - 1; y += 3.4) {
        ctx.beginPath();
        ctx.moveTo(-rx - 1, y);
        ctx.quadraticCurveTo(0, y + 1.6, rx + 1, y);
        ctx.stroke();
      }
      // Spherical longitude meridians
      for (let i = -2; i <= 2; i += 1) {
        const mx = i * (rx * 0.42);
        ctx.beginPath();
        ctx.moveTo(0, -ry);
        ctx.quadraticCurveTo(mx * 1.6, 0, 0, ry);
        ctx.stroke();
      }
      // Neon-magenta vertex nodes at key intersections
      ctx.fillStyle = magenta;
      ctx.beginPath();
      ctx.arc(0, -ry * 0.34, 0.9, 0, Math.PI * 2);
      ctx.arc(-4.2, 0.4, 0.8, 0, Math.PI * 2);
      ctx.arc(4.2, 0.4, 0.8, 0, Math.PI * 2);
      ctx.fill();
    });
  },
});

// 32. Chaotic Meme-Collage Print
registerSkinRenderer('meme_collage', {
  drawTorso(ctx, skeleton, skin, palette) {
    const red = skin.accent.base;
    const yellow = skin.secondary?.base ?? '#ffca3a';
    const o = palette.outline;
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      // Loud comic halftone accent blocks in background
      ctx.fillStyle = '#8ac926';
      ctx.fillRect(cx - rx - 1, topY, rx, 6.0);
      ctx.fillStyle = '#1982c4';
      ctx.fillRect(cx, topY + 5.5, rx + 1, 7.5);

      // Overlapping chaotic meme stickers
      drawMemeSticker(ctx, cx - 3.0, topY + 3.6, 'smiley', yellow, red, o, -0.22);
      drawMemeSticker(ctx, cx + 3.0, topY + 4.4, 'fire', red, yellow, o, 0.18);
      drawMemeSticker(ctx, cx - 1.4, topY + 8.8, 'stonks', '#2ec4b6', yellow, o, -0.1);
      drawMemeSticker(ctx, cx + 3.4, botY - 3.0, 'skull', '#ffffff', red, o, 0.25);
    });
  },
  drawHead(ctx, skeleton, skin, palette) {
    const red = skin.accent.base;
    const yellow = skin.secondary?.base ?? '#ffca3a';
    const o = palette.outline;
    withHeadClip(ctx, skeleton, (rx, ry) => {
      // Pop-art diagonal color blocks behind stickers
      ctx.fillStyle = '#ff9f1c';
      ctx.fillRect(-rx, -ry, rx * 0.95, ry * 0.9);
      ctx.fillStyle = '#6a4c93';
      ctx.fillRect(1.0, -ry, rx, ry * 0.8);

      drawMemeSticker(ctx, -rx * 0.48, -ry * 0.46, 'star', yellow, red, o, 0.2);
      drawMemeSticker(ctx, rx * 0.48, -ry * 0.42, 'smiley', yellow, red, o, -0.25);
      drawMemeSticker(ctx, -rx * 0.56, ry * 0.32, 'fire', red, yellow, o, -0.15);
      drawMemeSticker(ctx, rx * 0.52, ry * 0.36, 'stonks', '#2ec4b6', yellow, o, 0.16);
    });
  },
});

// 33. Cozy "Clean Aesthetic" Beige Tracksuit
registerSkinRenderer('beige_tracksuit', {
  drawTorso(ctx, skeleton, skin, palette, dir) {
    const cream = skin.accent.base;
    const taupe = skin.secondary?.base ?? '#9e8e7b';
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      if (dir === 'side') {
        // Minimalist twin cream athletic side stripes
        ctx.fillStyle = cream;
        ctx.fillRect(cx - 1.4, topY, 1.1, botY - topY);
        ctx.fillRect(cx + 0.4, topY, 1.1, botY - topY);
      } else {
        // Clean center half-zip seam
        if (dir === 'down') {
          ctx.strokeStyle = taupe;
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(cx, topY + 1.0);
          ctx.lineTo(cx, topY + 6.4);
          ctx.stroke();
          // Minimalist tonal embroidered bar logo on left chest
          ctx.fillStyle = taupe;
          ctx.fillRect(cx + 2.2, topY + 4.4, 2.4, 0.85);
        }
        // Subtle twin cream piping stripes along outer torso sides
        ctx.fillStyle = cream;
        ctx.fillRect(cx - rx + 0.6, topY, 1.0, botY - topY);
        ctx.fillRect(cx + rx - 1.6, topY, 1.0, botY - topY);
      }

      // Soft ribbed oatmeal waist cuff
      ctx.fillStyle = skin.body.shadow;
      ctx.fillRect(cx - rx - 1, botY - 2.2, (rx + 1) * 2, 2.4);
      ctx.strokeStyle = palette.outline;
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.moveTo(cx - rx, botY - 2.2);
      ctx.lineTo(cx + rx, botY - 2.2);
      ctx.stroke();
    });
  },
  drawTorsoOverlay(ctx, skeleton, skin, palette) {
    // Cozy mock-neck ribbed tracksuit collar
    const cx = skeleton.torsoCenter.x;
    const topY = skeleton.torsoTop.y;
    drawCelRoundedRect(
      ctx,
      cx - 4.0,
      topY - 0.8,
      8.0,
      2.3,
      1.0,
      skin.accent,
      palette.outline,
      0.85
    );
  },
  drawHead(ctx, skeleton, skin) {
    withHeadClip(ctx, skeleton, (rx, ry) => {
      // Soft minimalist beige fleece headband across the crown
      ctx.fillStyle = skin.accent.base;
      ctx.fillRect(-rx - 1, -ry + 2.4, (rx + 1) * 2, 2.6);
      ctx.fillStyle = skin.secondary?.base ?? '#9e8e7b';
      ctx.fillRect(-rx - 1, -ry + 4.8, (rx + 1) * 2, 0.55);
    });
  },
});
