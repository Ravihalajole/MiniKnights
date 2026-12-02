// base/skinDetailsBatch2.ts — Batch 2 (Skins 11–20)

import type { ToneRamp } from './palette';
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

function drawTrackingMarker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  stroke: string,
  dotColor: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.moveTo(-size, 0);
  ctx.lineTo(size, 0);
  ctx.moveTo(0, -size);
  ctx.lineTo(0, size);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, size * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = dotColor;
  ctx.fill();
  ctx.restore();
}

// ============================================================================
// BATCH 2 CATALOG (SKINS 11–20)
// ============================================================================

export const SKINS_BATCH_2: readonly DetailedSkinDef[] = [
  {
    id: 111,
    name: 'Pink Axolotl Suit',
    rarity: 'rare',
    unlockLevel: 6,
    patternId: 'pink_axolotl',
    body: { base: '#ffb8d1', shadow: '#e38fae', light: '#ffd9e7' },
    outline: '#59273b',
    accent: { base: '#eb5489', shadow: '#bd3364', light: '#ff82ae' },
    secondary: { base: '#fff0f5', shadow: '#e6cbd5', light: '#ffffff' },
  },
  {
    id: 112,
    name: 'Cardboard Box Armor',
    rarity: 'common',
    unlockLevel: 3,
    patternId: 'cardboard_box',
    body: { base: '#c99b6b', shadow: '#a17548', light: '#e0b88d' },
    outline: '#3d2817',
    accent: { base: '#e6d3a8', shadow: '#c4af82', light: '#f5e7c6' },
    secondary: { base: '#7d4c2c', shadow: '#59331a', light: '#9e6844' },
  },
  {
    id: 113,
    name: 'Missing Texture',
    rarity: 'epic',
    unlockLevel: 12,
    patternId: 'missing_texture',
    body: { base: '#f024f0', shadow: '#ba12ba', light: '#ff70ff' },
    outline: '#120d17',
    accent: { base: '#1a1621', shadow: '#0d0a12', light: '#322b3d' },
  },
  {
    id: 114,
    name: 'Bubble Wrap Suit',
    rarity: 'rare',
    unlockLevel: 7,
    patternId: 'bubble_wrap',
    body: { base: '#d9eff5', shadow: '#b0d5e0', light: '#f2fcff' },
    outline: '#365663',
    accent: { base: '#ffffff', shadow: '#cbe4ed', light: '#ffffff' },
  },
  {
    id: 115,
    name: 'Giant Banana',
    rarity: 'rare',
    unlockLevel: 5,
    patternId: 'giant_banana',
    body: { base: '#fae04b', shadow: '#d9b926', light: '#fff28c' },
    outline: '#423514',
    accent: { base: '#6b4d2b', shadow: '#4a3319', light: '#8c6940' },
    secondary: { base: '#b8d455', shadow: '#91ad34', light: '#d6ed82' },
  },
  {
    id: 116,
    name: 'Stick-Figure Doodle',
    rarity: 'common',
    unlockLevel: 4,
    patternId: 'stick_doodle',
    body: { base: '#faf9f5', shadow: '#e0ded5', light: '#ffffff' },
    outline: '#1f1e24',
    accent: { base: '#242329', shadow: '#121114', light: '#4a4854' },
    secondary: { base: '#e05348', shadow: '#b5382f', light: '#f57c73' },
  },
  {
    id: 117,
    name: 'Crumpled Tin Foil',
    rarity: 'rare',
    unlockLevel: 9,
    patternId: 'tin_foil',
    body: { base: '#c4ccd6', shadow: '#8c96a3', light: '#edf2f7' },
    outline: '#2e3540',
    accent: { base: '#ffffff', shadow: '#a9b3bf', light: '#ffffff' },
    secondary: { base: '#6f7987', shadow: '#515a66', light: '#939eab' },
  },
  {
    id: 118,
    name: 'Caution-Tape Mummy',
    rarity: 'rare',
    unlockLevel: 8,
    patternId: 'caution_mummy',
    body: { base: '#f5c72c', shadow: '#cca016', light: '#ffe16e' },
    outline: '#242018',
    accent: { base: '#26231e', shadow: '#14120f', light: '#423d35' },
  },
  {
    id: 119,
    name: 'Green Screen Suit',
    rarity: 'epic',
    unlockLevel: 11,
    patternId: 'green_screen',
    body: { base: '#00b844', shadow: '#008c33', light: '#3be072' },
    outline: '#093819',
    accent: { base: '#ffffff', shadow: '#c7f5d6', light: '#ffffff' },
    secondary: { base: '#121c15', shadow: '#080d0a', light: '#2b3d30' },
  },
  {
    id: 120,
    name: 'Brick Wall',
    rarity: 'common',
    unlockLevel: 5,
    patternId: 'brick_wall',
    body: { base: '#b85442', shadow: '#8c392b', light: '#d67463' },
    outline: '#361a15',
    accent: { base: '#ded5c5', shadow: '#bfb5a4', light: '#f2ece1' },
    secondary: { base: '#759e54', shadow: '#527537', light: '#9bc27a' },
  },
];

// ============================================================================
// BATCH 2 RENDERERS (SKINS 11–20)
// ============================================================================

// 11. Pink Axolotl Suit
registerSkinRenderer('pink_axolotl', {
  drawTorso(ctx, skeleton, skin, palette, dir) {
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      if (dir !== 'up') {
        const bx = dir === 'side' ? cx + 2.8 : cx;
        const brx = dir === 'side' ? 3.5 : rx * 0.62;
        ctx.beginPath();
        ctx.ellipse(bx, (topY + botY) * 0.5 + 0.8, brx, 5.1, 0, 0, Math.PI * 2);
        ctx.fillStyle = skin.secondary?.base ?? '#fff0f5';
        ctx.fill();
        ctx.strokeStyle = palette.outline;
        ctx.lineWidth = 0.7;
        ctx.stroke();
      } else {
        // Dorsal ridge stripe down the back
        ctx.fillStyle = skin.accent.base;
        ctx.fillRect(cx - 1.1, topY, 2.2, botY - topY);
      }
    });
  },
  drawHead(ctx, skeleton, skin, palette, dir) {
    withHeadClip(ctx, skeleton, (rx, ry) => {
      if (dir !== 'up') {
        // Soft pale inner face-cutout ring
        const ox = dir === 'side' ? 3.4 : 0;
        ctx.beginPath();
        ctx.ellipse(ox, 1.2, dir === 'side' ? 6.0 : rx * 0.74, ry * 0.7, 0, 0, Math.PI * 2);
        ctx.fillStyle = skin.secondary?.base ?? '#fff0f5';
        ctx.fill();
        ctx.strokeStyle = palette.outline;
        ctx.lineWidth = 0.85;
        ctx.stroke();
      }
    });
  },
  drawHeadOverlay(ctx, skeleton, skin, palette, dir) {
    // 3 iconic feathery magenta gill stalks on each side of the head
    const { x: hx, y: hy } = skeleton.headCenter;
    const rx = skeleton.headRx;
    const o = palette.outline;

    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(skeleton.headTilt);

    const drawGillFrills = (side: number, baseX: number): void => {
      const angles = [-0.52, -0.05, 0.42];
      const offsetsY = [-3.4, 0.2, 3.6];
      for (let i = 0; i < 3; i += 1) {
        const ang = angles[i]!;
        const oy = offsetsY[i]!;
        ctx.save();
        ctx.translate(baseX, oy);
        ctx.rotate(side * ang);
        drawCelCapsule(ctx, 0, 0, side * 4.4, 0, 1.15, skin.accent, o, 0.8);
        // Tiny feathery gill tips
        ctx.fillStyle = skin.accent.light;
        ctx.beginPath();
        ctx.arc(side * 2.4, -1.1, 0.65, 0, Math.PI * 2);
        ctx.arc(side * 3.6, 1.0, 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    if (dir === 'side') {
      drawGillFrills(-1, -rx * 0.55);
    } else {
      drawGillFrills(-1, -rx + 1.0);
      drawGillFrills(1, rx - 1.0);
    }
    ctx.restore();
  },
  drawBackOverlay(ctx, skeleton, skin, palette, dir) {
    if (dir === 'down') {
      return;
    }
    const { x: ax } = skeleton.backAnchor;
    const ty = skeleton.torsoBottom.y - 1.6;
    const o = palette.outline;
    ctx.save();
    if (dir === 'side') {
      // Translucent finned axolotl tail
      drawCelEllipse(ctx, ax - 3.6, ty - 1.2, 5.2, 2.5, skin.accent, o, 0.85, 0.22);
      drawCelCapsule(ctx, ax + 1.6, ty, ax - 5.4, ty - 1.8, 1.35, skin.body, o, 0.9);
    } else {
      drawCelEllipse(ctx, ax + 4.0, ty - 1.4, 4.6, 2.2, skin.accent, o, 0.85, -0.25);
      drawCelCapsule(ctx, ax, ty, ax + 5.8, ty - 2.0, 1.3, skin.body, o, 0.9);
    }
    ctx.restore();
  },
});

// 12. Cardboard Box Armor
registerSkinRenderer('cardboard_box', {
  drawTorso(ctx, skeleton, skin, palette, dir) {
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      // Boxy corrugated seam lines
      ctx.strokeStyle = skin.body.shadow;
      ctx.lineWidth = 0.85;
      ctx.strokeRect(cx - rx + 1.2, topY + 1.6, (rx - 1.2) * 2, botY - topY - 3.2);

      // Tan packing tape strip down the center
      ctx.fillStyle = skin.accent.base;
      ctx.fillRect(cx - 1.8, topY - 1, 3.6, botY - topY + 2);
      ctx.strokeStyle = skin.accent.shadow;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(cx - 1.8, topY);
      ctx.lineTo(cx - 1.8, botY);
      ctx.moveTo(cx + 1.8, topY);
      ctx.lineTo(cx + 1.8, botY);
      ctx.stroke();

      // Printed shipping arrows ("THIS SIDE UP") on chest
      if (dir !== 'up') {
        const ax = dir === 'side' ? cx + 2.8 : cx - 3.8;
        const ay = topY + 8.6;
        ctx.strokeStyle = skin.secondary?.base ?? '#7d4c2c';
        ctx.lineWidth = 0.85;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ax, ay + 2.2);
        ctx.lineTo(ax, ay - 1.4);
        ctx.moveTo(ax - 1.2, ay - 0.2);
        ctx.lineTo(ax, ay - 1.4);
        ctx.lineTo(ax + 1.2, ay - 0.2);
        ctx.moveTo(ax - 1.5, ay + 2.8);
        ctx.lineTo(ax + 1.5, ay + 2.8);
        ctx.stroke();
      }
    });
  },
  drawTorsoOverlay(ctx, skeleton, skin, palette) {
    // Folded cardboard shoulder flaps
    const o = palette.outline;
    drawCelRoundedRect(ctx, skeleton.leftShoulder.x - 2.6, skeleton.leftShoulder.y - 2.4, 4.6, 2.4, 0.5, skin.body, o, 0.85);
    drawCelRoundedRect(ctx, skeleton.rightShoulder.x - 2.0, skeleton.rightShoulder.y - 2.4, 4.6, 2.4, 0.5, skin.body, o, 0.85);
  },
  drawHead(ctx, skeleton, skin, palette) {
    withHeadClip(ctx, skeleton, (rx, ry) => {
      // Packing tape across top of box helmet
      ctx.fillStyle = skin.accent.base;
      ctx.fillRect(-rx - 2, -ry + 2.6, (rx + 2) * 2, 2.8);
      // Corrugated cardboard crease lines
      ctx.strokeStyle = skin.body.shadow;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(-rx + 2, -ry + 5.4);
      ctx.lineTo(rx - 2, -ry + 5.4);
      ctx.stroke();
      // Small barcode stamp on temple
      ctx.fillStyle = palette.outline;
      for (let i = 0; i < 4; i += 1) {
        ctx.fillRect(4.2 + i * 1.1, -3.5, i % 2 === 0 ? 0.65 : 0.4, 2.4);
      }
    });
  },
  drawHeadOverlay(ctx, skeleton, skin, palette) {
    // Open folded cardboard box ear-flaps on top of head
    const { x: hx, y: hy } = skeleton.headCenter;
    const ry = skeleton.headRy;
    const o = palette.outline;
    ctx.save();
    ctx.translate(hx, hy - ry);
    ctx.rotate(skeleton.headTilt);
    ctx.save();
    ctx.rotate(-0.22);
    drawCelRoundedRect(ctx, -8.5, -1.6, 7.6, 2.6, 0.4, skin.body, o, 0.9);
    ctx.restore();
    ctx.save();
    ctx.rotate(0.22);
    drawCelRoundedRect(ctx, 0.9, -1.6, 7.6, 2.6, 0.4, skin.body, o, 0.9);
    ctx.restore();
    ctx.restore();
  },
});

// 13. "Missing Texture" Purple-and-Black Checkerboard
registerSkinRenderer('missing_texture', {
  drawTorso(ctx, skeleton, skin) {
    const cell = 3.2;
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      const startX = cx - rx - cell;
      const startY = topY - 1;
      for (let row = 0; startY + row * cell < botY + cell; row += 1) {
        for (let col = 0; startX + col * cell < cx + rx + cell; col += 1) {
          const isDark = (row + col) % 2 === 0;
          ctx.fillStyle = isDark ? skin.accent.base : skin.body.base;
          ctx.fillRect(startX + col * cell, startY + row * cell, cell + 0.15, cell + 0.15);
        }
      }
      // Preserve 3-tone cel shading over the checkerboard
      ctx.fillStyle = 'rgba(18, 13, 23, 0.24)';
      ctx.fillRect(cx + rx * 0.35, topY, rx, botY - topY);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(cx - rx, topY, rx * 0.5, (botY - topY) * 0.45);
    });
  },
  drawHead(ctx, skeleton, skin) {
    const cell = 3.4;
    withHeadClip(ctx, skeleton, (rx, ry) => {
      for (let row = -4; row <= 4; row += 1) {
        for (let col = -4; col <= 4; col += 1) {
          const isDark = ((row + col) & 1) === 0;
          ctx.fillStyle = isDark ? skin.accent.base : skin.body.base;
          ctx.fillRect(col * cell, row * cell, cell + 0.15, cell + 0.15);
        }
      }
      // Subtle cel highlight on upper-left of head
      ctx.beginPath();
      ctx.ellipse(-rx * 0.35, -ry * 0.4, rx * 0.4, ry * 0.26, -0.35, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fill();
    });
  },
});

// 14. Bubble Wrap Suit
registerSkinRenderer('bubble_wrap', {
  drawTorso(ctx, skeleton, skin) {
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      const r = 1.65;
      const stepX = 3.5;
      const stepY = 3.1;
      for (let row = 0; topY + row * stepY < botY + 2; row += 1) {
        const y = topY + 1.6 + row * stepY;
        const offsetX = row % 2 === 0 ? 0 : stepX * 0.5;
        for (let x = cx - rx - 1 + offsetX; x <= cx + rx + 1; x += stepX) {
          // Bubble body
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fillStyle = skin.body.light;
          ctx.fill();
          ctx.strokeStyle = skin.body.shadow;
          ctx.lineWidth = 0.6;
          ctx.stroke();

          // Glossy plastic highlight arc
          ctx.beginPath();
          ctx.arc(x - 0.45, y - 0.45, r * 0.42, 0, Math.PI * 2);
          ctx.fillStyle = skin.accent.base;
          ctx.fill();
        }
      }
    });
  },
  drawHead(ctx, skeleton, skin) {
    withHeadClip(ctx, skeleton, (rx, ry) => {
      const r = 1.75;
      const stepX = 3.8;
      const stepY = 3.3;
      for (let row = -3; row <= 3; row += 1) {
        const y = row * stepY;
        const offsetX = (row & 1) === 0 ? 0 : stepX * 0.5;
        for (let x = -rx - 1 + offsetX; x <= rx + 1; x += stepX) {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fillStyle = skin.body.light;
          ctx.fill();
          ctx.strokeStyle = skin.body.shadow;
          ctx.lineWidth = 0.6;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(x - 0.5, y - 0.5, r * 0.4, 0, Math.PI * 2);
          ctx.fillStyle = skin.accent.base;
          ctx.fill();
        }
      }
    });
  },
});

// 15. Giant Banana Costume
registerSkinRenderer('giant_banana', {
  drawTorso(ctx, skeleton, skin) {
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      // Subtle green tint near shoulders and dark brown banana bottom tip
      ctx.fillStyle = skin.secondary?.base ?? '#b8d455';
      ctx.fillRect(cx - rx - 2, topY - 1, (rx + 2) * 2, 2.2);

      // Curved longitudinal banana peel ridges
      ctx.strokeStyle = skin.body.shadow;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(cx - 2.8, topY);
      ctx.quadraticCurveTo(cx - 4.0, (topY + botY) * 0.5, cx - 2.4, botY);
      ctx.moveTo(cx + 2.8, topY);
      ctx.quadraticCurveTo(cx + 4.0, (topY + botY) * 0.5, cx + 2.4, botY);
      ctx.stroke();

      // Dark brown bottom nub
      ctx.fillStyle = skin.accent.base;
      ctx.beginPath();
      ctx.ellipse(cx, botY + 0.4, 3.0, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  },
  drawHead(ctx, skeleton, skin, palette, dir) {
    withHeadClip(ctx, skeleton, (rx, ry) => {
      // Greenish crown fade
      ctx.fillStyle = skin.secondary?.base ?? '#b8d455';
      ctx.fillRect(-rx - 2, -ry - 1, (rx + 2) * 2, 3.4);

      // Banana costume face cutout
      if (dir !== 'up') {
        const ox = dir === 'side' ? 3.8 : 0;
        ctx.beginPath();
        ctx.ellipse(ox, 1.4, dir === 'side' ? 5.8 : rx * 0.7, ry * 0.66, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#f5e6d3';
        ctx.fill();
        ctx.strokeStyle = palette.outline;
        ctx.lineWidth = 0.95;
        ctx.stroke();
      }
    });
  },
  drawHeadOverlay(ctx, skeleton, skin, palette) {
    // Curved fibrous brown banana stem on top of head
    const { x: hx, y: hy } = skeleton.headCenter;
    const ry = skeleton.headRy;
    const o = palette.outline;
    ctx.save();
    ctx.translate(hx, hy - ry);
    ctx.rotate(skeleton.headTilt);
    ctx.beginPath();
    ctx.moveTo(-2.6, 1.4);
    ctx.quadraticCurveTo(-1.4, -3.2, 1.8, -4.4);
    ctx.lineTo(3.4, -3.2);
    ctx.quadraticCurveTo(1.2, -1.6, 2.4, 1.4);
    ctx.closePath();
    ctx.fillStyle = skin.accent.base;
    ctx.fill();
    ctx.strokeStyle = o;
    ctx.lineWidth = OUTLINE_W;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  },
});

// 16. Stick-Figure Doodle (marker drawn on the white body)
registerSkinRenderer('stick_doodle', {
  drawTorso(ctx, skeleton, skin, _palette, dir) {
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      // Faint notebook ruled blue lines
      ctx.strokeStyle = 'rgba(130, 175, 220, 0.35)';
      ctx.lineWidth = 0.55;
      for (let y = topY + 2.5; y < botY; y += 3.0) {
        ctx.beginPath();
        ctx.moveTo(cx - rx - 2, y);
        ctx.lineTo(cx + rx + 2, y);
        ctx.stroke();
      }

      // Hand-drawn black marker stick figure on the chest/back
      const sx = dir === 'side' ? cx + 1.6 : cx;
      const sy = topY + 3.4;
      ctx.strokeStyle = skin.accent.base;
      ctx.lineWidth = 1.0;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Stick head
      ctx.beginPath();
      ctx.arc(sx, sy + 1.1, 1.6, 0, Math.PI * 2);
      ctx.stroke();
      // Stick body + waving arms + legs
      ctx.beginPath();
      ctx.moveTo(sx, sy + 2.7);
      ctx.lineTo(sx, sy + 6.4);
      ctx.moveTo(sx - 3.0, sy + 3.4);
      ctx.lineTo(sx, sy + 4.4);
      ctx.lineTo(sx + 3.0, sy + 3.0);
      ctx.moveTo(sx - 2.0, sy + 9.2);
      ctx.lineTo(sx, sy + 6.4);
      ctx.lineTo(sx + 2.2, sy + 9.0);
      ctx.stroke();

      // Little red marker heart doodle beside it
      ctx.strokeStyle = skin.secondary?.base ?? '#e05348';
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.arc(sx + 4.2, sy + 2.0, 0.9, 0, Math.PI * 2);
      ctx.stroke();
    });
  },
  drawHead(ctx, skeleton, skin) {
    withHeadClip(ctx, skeleton, (rx, ry) => {
      // Sketchy marker scribble halo / spiral on forehead
      ctx.strokeStyle = skin.accent.base;
      ctx.lineWidth = 0.85;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-5.2, -ry + 4.2);
      ctx.lineTo(-3.4, -ry + 2.2);
      ctx.lineTo(-1.8, -ry + 4.4);
      ctx.lineTo(0.2, -ry + 2.0);
      ctx.lineTo(2.2, -ry + 4.3);
      ctx.lineTo(4.4, -ry + 2.3);
      ctx.stroke();

      // Red marker star doodle on side of head
      ctx.strokeStyle = skin.secondary?.base ?? '#e05348';
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(-rx + 3.6, 1.2);
      ctx.lineTo(-rx + 6.0, 1.2);
      ctx.moveTo(-rx + 4.8, 0.0);
      ctx.lineTo(-rx + 4.8, 2.4);
      ctx.stroke();
    });
  },
});

// 17. Crumpled Tin Foil Wrap
registerSkinRenderer('tin_foil', {
  drawTorso(ctx, skeleton, skin) {
    const dark = skin.secondary?.base ?? '#6f7987';
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      const midY = (topY + botY) * 0.5;
      // Sharp flat-shaded metallic crinkle facets
      const facets: readonly [readonly [number, number][], string][] = [
        [[[cx - rx, topY], [cx - 1.5, topY + 4.2], [cx - rx, midY + 1]], skin.body.light],
        [[[cx - 1.5, topY + 4.2], [cx + 4.2, topY + 2.2], [cx + 1.0, midY + 2.5]], skin.accent.base],
        [[[cx + 4.2, topY + 2.2], [cx + rx + 1, topY], [cx + rx + 1, midY + 3]], dark],
        [[[cx - rx, midY + 1], [cx + 1.0, midY + 2.5], [cx - 3.0, botY + 1]], skin.body.shadow],
        [[[cx + 1.0, midY + 2.5], [cx + rx + 1, midY + 3], [cx + 2.5, botY + 1]], skin.body.light],
        [[[cx - 3.0, botY + 1], [cx + 1.0, midY + 2.5], [cx + 2.5, botY + 1]], dark],
      ];
      for (let i = 0; i < facets.length; i += 1) {
        const [pts, color] = facets[i]!;
        ctx.beginPath();
        ctx.moveTo(pts[0]![0], pts[0]![1]);
        for (let j = 1; j < pts.length; j += 1) {
          ctx.lineTo(pts[j]![0], pts[j]![1]);
        }
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      }
    });
  },
  drawHead(ctx, skeleton, skin) {
    const dark = skin.secondary?.base ?? '#6f7987';
    withHeadClip(ctx, skeleton, (rx, ry) => {
      const facets: readonly [readonly [number, number][], string][] = [
        [[[-rx, -ry], [0, -ry], [-4, -1]], skin.accent.base],
        [[[0, -ry], [rx, -ry], [4, -2]], skin.body.light],
        [[[-rx, -ry], [-4, -1], [-rx, ry * 0.5]], skin.body.shadow],
        [[[-4, -1], [4, -2], [1, 5]], skin.body.light],
        [[[4, -2], [rx, -ry], [rx, 4]], dark],
        [[[-4, -1], [1, 5], [-6, ry]], dark],
        [[[1, 5], [rx, 4], [4, ry]], skin.body.shadow],
      ];
      for (let i = 0; i < facets.length; i += 1) {
        const [pts, color] = facets[i]!;
        ctx.beginPath();
        ctx.moveTo(pts[0]![0], pts[0]![1]);
        for (let j = 1; j < pts.length; j += 1) {
          ctx.lineTo(pts[j]![0], pts[j]![1]);
        }
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      }
    });
  },
});

// 18. Yellow Caution-Tape Mummy
registerSkinRenderer('caution_mummy', {
  drawTorso(ctx, skeleton, skin, palette) {
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      // Dark under-wrap
      ctx.fillStyle = skin.accent.shadow;
      ctx.fillRect(cx - rx - 2, topY - 1, (rx + 2) * 2, botY - topY + 2);

      // Crisscrossing yellow hazard-tape bandages
      const drawBand = (y: number, angle: number): void => {
        ctx.save();
        ctx.translate(cx, y);
        ctx.rotate(angle);
        ctx.fillStyle = skin.body.base;
        ctx.fillRect(-rx - 4, -2.0, (rx + 4) * 2, 4.0);
        // Black hazard chevron stripes
        ctx.fillStyle = skin.accent.base;
        for (let x = -rx - 4; x < rx + 6; x += 4.2) {
          ctx.beginPath();
          ctx.moveTo(x, -2.0);
          ctx.lineTo(x + 2.0, -2.0);
          ctx.lineTo(x + 0.6, 2.0);
          ctx.lineTo(x - 1.4, 2.0);
          ctx.closePath();
          ctx.fill();
        }
        ctx.strokeStyle = palette.outline;
        ctx.lineWidth = 0.65;
        ctx.strokeRect(-rx - 4, -2.0, (rx + 4) * 2, 4.0);
        ctx.restore();
      };

      drawBand(topY + 2.5, 0.14);
      drawBand(topY + 6.4, -0.12);
      drawBand(topY + 10.4, 0.1);
    });
  },
  drawHead(ctx, skeleton, skin, palette) {
    withHeadClip(ctx, skeleton, (rx, ry) => {
      // Wrapped caution-tape bandages around head
      const drawBand = (y: number, angle: number): void => {
        ctx.save();
        ctx.translate(0, y);
        ctx.rotate(angle);
        ctx.fillStyle = skin.body.base;
        ctx.fillRect(-rx - 4, -2.2, (rx + 4) * 2, 4.4);
        ctx.fillStyle = skin.accent.base;
        for (let x = -rx - 4; x < rx + 6; x += 4.4) {
          ctx.beginPath();
          ctx.moveTo(x, -2.2);
          ctx.lineTo(x + 2.1, -2.2);
          ctx.lineTo(x + 0.6, 2.2);
          ctx.lineTo(x - 1.5, 2.2);
          ctx.closePath();
          ctx.fill();
        }
        ctx.strokeStyle = palette.outline;
        ctx.lineWidth = 0.65;
        ctx.strokeRect(-rx - 4, -2.2, (rx + 4) * 2, 4.4);
        ctx.restore();
      };

      drawBand(-ry * 0.62, -0.14);
      drawBand(-ry * 0.12, 0.1);
      drawBand(ry * 0.48, -0.08);
    });
  },
  drawBackOverlay(ctx, skeleton, skin, palette, dir) {
    // Loose trailing caution tape fluttering behind
    const { x: ax, y: ay } = skeleton.backAnchor;
    const o = palette.outline;
    const sway = skeleton.state === 'dash' ? -3.0 : -0.8;
    ctx.save();
    ctx.translate(dir === 'side' ? ax - 1.0 : ax + 5.8, ay - 2.0);
    ctx.rotate(dir === 'side' ? 0.35 + sway * 0.05 : -0.2);
    drawCelRoundedRect(ctx, -1.6, 0, 3.2, 8.2, 0.6, skin.body, o, 0.85);
    ctx.fillStyle = skin.accent.base;
    ctx.fillRect(-1.4, 1.8, 2.8, 1.3);
    ctx.fillRect(-1.4, 5.0, 2.8, 1.3);
    ctx.restore();
  },
});

// 19. Green Screen (Chroma Key) Suit
registerSkinRenderer('green_screen', {
  drawTorso(ctx, skeleton, skin, _palette, dir) {
    const dot = skin.secondary?.base ?? '#121c15';
    withTorsoClip(ctx, skeleton, (cx, topY, botY) => {
      // VFX motion-capture tracking crosshairs
      if (dir === 'side') {
        drawTrackingMarker(ctx, cx + 1.8, topY + 4.6, 1.8, skin.accent.base, dot);
        drawTrackingMarker(ctx, cx + 1.6, botY - 4.0, 1.8, skin.accent.base, dot);
      } else {
        drawTrackingMarker(ctx, cx - 3.2, topY + 4.4, 1.6, skin.accent.base, dot);
        drawTrackingMarker(ctx, cx + 3.2, topY + 4.4, 1.6, skin.accent.base, dot);
        drawTrackingMarker(ctx, cx, botY - 4.2, 1.8, skin.accent.base, dot);
      }
    });
  },
  drawHead(ctx, skeleton, skin, _palette, dir) {
    const dot = skin.secondary?.base ?? '#121c15';
    withHeadClip(ctx, skeleton, (_rx, ry) => {
      if (dir === 'side') {
        drawTrackingMarker(ctx, 2.2, -ry * 0.45, 1.8, skin.accent.base, dot);
        drawTrackingMarker(ctx, -3.2, 1.2, 1.6, skin.accent.base, dot);
      } else {
        drawTrackingMarker(ctx, 0, -ry * 0.5, 1.9, skin.accent.base, dot);
        drawTrackingMarker(ctx, -5.6, 2.2, 1.5, skin.accent.base, dot);
        drawTrackingMarker(ctx, 5.6, 2.2, 1.5, skin.accent.base, dot);
      }
    });
  },
});

// 20. Brick Wall Texture
registerSkinRenderer('brick_wall', {
  drawTorso(ctx, skeleton, skin) {
    const mortar = skin.accent.base;
    const moss = skin.secondary?.base ?? '#759e54';
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      // Mortar background
      ctx.fillStyle = mortar;
      ctx.fillRect(cx - rx - 2, topY - 1, (rx + 2) * 2, botY - topY + 2);

      const bw = 4.6;
      const bh = 2.6;
      const gap = 0.7;
      for (let row = 0; topY + row * (bh + gap) < botY + 2; row += 1) {
        const y = topY + row * (bh + gap);
        const offsetX = row % 2 === 0 ? 0 : (bw + gap) * 0.5;
        for (let col = -3; col <= 3; col += 1) {
          const x = cx + col * (bw + gap) - offsetX;
          const tone = (row + col) % 3 === 0 ? skin.body.shadow : (row + col) % 3 === 1 ? skin.body.light : skin.body.base;
          roundedRectPath(ctx, x, y, bw, bh, 0.35);
          ctx.fillStyle = tone;
          ctx.fill();
        }
      }

      // Little tuft of wall moss tucked in a mortar joint
      ctx.fillStyle = moss;
      ctx.beginPath();
      ctx.arc(cx - 2.6, topY + 6.2, 1.1, 0, Math.PI * 2);
      ctx.arc(cx - 1.5, topY + 6.5, 0.85, 0, Math.PI * 2);
      ctx.fill();
    });
  },
  drawHead(ctx, skeleton, skin) {
    const mortar = skin.accent.base;
    const moss = skin.secondary?.base ?? '#759e54';
    withHeadClip(ctx, skeleton, (rx, ry) => {
      ctx.fillStyle = mortar;
      ctx.fillRect(-rx - 2, -ry - 2, (rx + 2) * 2, (ry + 2) * 2);

      const bw = 5.0;
      const bh = 2.8;
      const gap = 0.75;
      for (let row = -4; row <= 4; row += 1) {
        const y = row * (bh + gap);
        const offsetX = (row & 1) === 0 ? 0 : (bw + gap) * 0.5;
        for (let col = -3; col <= 3; col += 1) {
          const x = col * (bw + gap) - offsetX;
          const tone = ((row * 2 + col) % 3 + 3) % 3;
          ctx.fillStyle = tone === 0 ? skin.body.shadow : tone === 1 ? skin.body.light : skin.body.base;
          roundedRectPath(ctx, x, y, bw, bh, 0.4);
          ctx.fill();
        }
      }

      // Tiny moss patch near upper-left mortar
      ctx.fillStyle = moss;
      ctx.beginPath();
      ctx.arc(-4.8, -5.6, 1.2, 0, Math.PI * 2);
      ctx.arc(-3.5, -5.2, 0.9, 0, Math.PI * 2);
      ctx.fill();
    });
  },
});
