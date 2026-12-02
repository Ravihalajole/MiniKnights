// base/skinDetailsBatch3.ts — Batch 3 (Skins 21–30)

import {
  OUTLINE_W,
  barrelPath,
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

function drawPaintSplat(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  highlight: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.arc(r * 0.9, -r * 0.4, r * 0.48, 0, Math.PI * 2);
  ctx.arc(-r * 0.85, r * 0.55, r * 0.42, 0, Math.PI * 2);
  ctx.arc(r * 0.35, r * 1.15, r * 0.32, 0, Math.PI * 2);
  ctx.fill();
  // Wet paint drip
  ctx.beginPath();
  ctx.moveTo(-r * 0.3, r * 0.4);
  ctx.quadraticCurveTo(-r * 0.35, r * 2.0, -r * 0.05, r * 2.2);
  ctx.quadraticCurveTo(r * 0.25, r * 2.0, r * 0.22, r * 0.4);
  ctx.closePath();
  ctx.fill();
  // Glossy wet highlight
  ctx.fillStyle = highlight;
  ctx.beginPath();
  ctx.ellipse(-r * 0.32, -r * 0.32, r * 0.32, r * 0.18, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCoquetteBow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  fill: string,
  shadow: string,
  outline: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Hanging ribbon tails
  ctx.fillStyle = shadow;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 0.7;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-0.4, 0.5);
  ctx.lineTo(-2.4, 4.2);
  ctx.lineTo(-1.1, 3.7);
  ctx.lineTo(-0.3, 4.4);
  ctx.lineTo(0.2, 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0.4, 0.5);
  ctx.lineTo(2.4, 4.2);
  ctx.lineTo(1.1, 3.7);
  ctx.lineTo(0.3, 4.4);
  ctx.lineTo(-0.2, 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Left & right ribbon loops
  ctx.fillStyle = fill;
  for (let side = -1; side <= 1; side += 2) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(side * 2.2, -2.4, side * 4.4, -1.6, side * 4.0, 0.3);
    ctx.bezierCurveTo(side * 3.8, 2.0, side * 1.8, 1.8, 0, 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Center knot
  ctx.beginPath();
  ctx.ellipse(0, 0.2, 1.15, 0.95, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// BATCH 3 CATALOG (SKINS 21–30)
// ============================================================================

export const SKINS_BATCH_3: readonly DetailedSkinDef[] = [
  {
    id: 121,
    name: 'Inflated Balloon Suit',
    rarity: 'rare',
    unlockLevel: 7,
    patternId: 'balloon_sumo',
    body: { base: '#f06478', shadow: '#c44155', light: '#ff96a5' },
    outline: '#42161e',
    accent: { base: '#fff5f7', shadow: '#e6cfd4', light: '#ffffff' },
    secondary: { base: '#3d5894', shadow: '#263a69', light: '#5f7ec2' },
  },
  {
    id: 122,
    name: 'Wet Paint Splatters',
    rarity: 'common',
    unlockLevel: 4,
    patternId: 'paint_splatters',
    body: { base: '#f5f4f0', shadow: '#dbd8cf', light: '#ffffff' },
    outline: '#2b2a30',
    accent: { base: '#e84a5f', shadow: '#bd2f42', light: '#ff7a8c' },
    secondary: { base: '#3ea8e6', shadow: '#237eb5', light: '#75caff' },
  },
  {
    id: 123,
    name: 'Fuzzy Monster Suit',
    rarity: 'epic',
    unlockLevel: 13,
    patternId: 'fuzzy_monster',
    body: { base: '#b594c7', shadow: '#8d6ba1', light: '#d6baf0' },
    outline: '#2f1f3b',
    accent: { base: '#f5e6d8', shadow: '#d9c4b0', light: '#fff7f0' },
    secondary: { base: '#69c9b0', shadow: '#44a189', light: '#96ebd5' },
  },
  {
    id: 124,
    name: 'Liquid Chrome Y2K',
    rarity: 'epic',
    unlockLevel: 15,
    patternId: 'liquid_chrome',
    body: { base: '#b8c3d4', shadow: '#5e6b80', light: '#f5f9ff' },
    outline: '#1e2430',
    accent: { base: '#ffffff', shadow: '#8c9cb3', light: '#ffffff' },
    secondary: { base: '#46546b', shadow: '#273142', light: '#7385a3' },
  },
  {
    id: 125,
    name: 'Baggy Streetwear Hoodie',
    rarity: 'rare',
    unlockLevel: 6,
    patternId: 'streetwear_hoodie',
    body: { base: '#3d424d', shadow: '#272b33', light: '#5a6170' },
    outline: '#16181f',
    accent: { base: '#e85d3f', shadow: '#bd3f24', light: '#ff856b' },
    secondary: { base: '#e6e4dc', shadow: '#c2bfb4', light: '#ffffff' },
  },
  {
    id: 126,
    name: 'VHS Static Glitch',
    rarity: 'epic',
    unlockLevel: 14,
    patternId: 'vhs_glitch',
    body: { base: '#494e5c', shadow: '#2d313b', light: '#6e758a' },
    outline: '#12131a',
    accent: { base: '#3bf0e4', shadow: '#1fb5ab', light: '#99fff8' },
    secondary: { base: '#ff3877', shadow: '#c41a50', light: '#ff85ab' },
  },
  {
    id: 127,
    name: 'Retro Low-Poly PS1',
    rarity: 'epic',
    unlockLevel: 12,
    patternId: 'low_poly_ps1',
    body: { base: '#7d8fa8', shadow: '#516178', light: '#a9bcd6' },
    outline: '#1f2633',
    accent: { base: '#e08b4f', shadow: '#b56731', light: '#f7b07c' },
    secondary: { base: '#59a886', shadow: '#3a7d60', light: '#82cfa9' },
  },
  {
    id: 128,
    name: 'Holographic Foil',
    rarity: 'epic',
    unlockLevel: 16,
    patternId: 'holo_foil',
    body: { base: '#d9c7f7', shadow: '#b09bd6', light: '#f2ebff' },
    outline: '#342c4a',
    accent: { base: '#8ce6f5', shadow: '#5cbcd1', light: '#c9f8ff' },
    secondary: { base: '#ffe28a', shadow: '#dbb856', light: '#fff4c4' },
  },
  {
    id: 129,
    name: 'Thermal Heat-Map',
    rarity: 'epic',
    unlockLevel: 15,
    patternId: 'thermal_vision',
    body: { base: '#34268c', shadow: '#1b1259', light: '#5746b8' },
    outline: '#110a33',
    accent: { base: '#f5425d', shadow: '#c2233b', light: '#ff7a8e' },
    secondary: { base: '#ffe24d', shadow: '#f09c26', light: '#ffffff' },
  },
  {
    id: 130,
    name: 'Coquette Ribbon',
    rarity: 'rare',
    unlockLevel: 8,
    patternId: 'coquette_ribbon',
    body: { base: '#fcebf0', shadow: '#e3cbd3', light: '#ffffff' },
    outline: '#593341',
    accent: { base: '#f59ab5', shadow: '#d1718e', light: '#ffc4d6' },
    secondary: { base: '#ffffff', shadow: '#e8dce0', light: '#ffffff' },
  },
];

// ============================================================================
// BATCH 3 RENDERERS (SKINS 21–30)
// ============================================================================

// 21. Inflated Balloon / Sumo Suit
registerSkinRenderer('balloon_sumo', {
  drawTorsoOverlay(ctx, skeleton, skin, palette, dir) {
    // Oversized puffy inflated vinyl belly ring extending slightly past normal torso
    const cx = skeleton.torsoCenter.x;
    const cy = skeleton.torsoCenter.y + 0.8;
    const o = palette.outline;
    const mawashi = skin.secondary ?? skin.accent;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(skeleton.torsoTilt);

    // Puffy outer balloon torso bulge
    drawCelEllipse(ctx, 0, 0.2, skeleton.torsoBellyRx + 2.4, 7.6, skin.body, o, OUTLINE_W);

    // Glossy latex balloon specular reflection
    ctx.fillStyle = skin.accent.base;
    ctx.beginPath();
    ctx.ellipse(-3.8, -3.2, 2.2, 1.1, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-5.2, -1.3, 0.65, 0, Math.PI * 2);
    ctx.fill();

    // Sumo mawashi belt wrapped around the lower balloon waist
    drawCelRoundedRect(
      ctx,
      -(skeleton.torsoBellyRx + 2.1),
      2.6,
      (skeleton.torsoBellyRx + 2.1) * 2,
      3.0,
      1.2,
      mawashi,
      o,
      0.95
    );
    if (dir === 'up') {
      // Big sumo belt knot in back
      drawCelEllipse(ctx, 0, 3.8, 3.0, 2.1, mawashi, o, 0.9);
    }

    // Little inflation valve plug on lower-right hip
    if (dir !== 'up') {
      drawCelEllipse(ctx, skeleton.torsoBellyRx + 1.2, 0.6, 1.0, 1.0, skin.accent, o, 0.7);
    }
    ctx.restore();
  },
  drawHead(ctx, skeleton, skin) {
    withHeadClip(ctx, skeleton, (rx, ry) => {
      // Shiny inflated latex highlight on upper-left of head
      ctx.fillStyle = skin.accent.base;
      ctx.beginPath();
      ctx.ellipse(-rx * 0.42, -ry * 0.42, 3.0, 1.45, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-rx * 0.62, -ry * 0.16, 0.75, 0, Math.PI * 2);
      ctx.fill();
    });
  },
  drawHeadOverlay(ctx, skeleton, skin, palette) {
    // Tied balloon knot on top of head
    const { x: hx, y: hy } = skeleton.headCenter;
    const ry = skeleton.headRy;
    ctx.save();
    ctx.translate(hx, hy - ry);
    ctx.rotate(skeleton.headTilt);
    ctx.beginPath();
    ctx.moveTo(-1.2, 0.8);
    ctx.lineTo(-2.4, -2.0);
    ctx.quadraticCurveTo(0, -2.8, 2.4, -2.0);
    ctx.lineTo(1.2, 0.8);
    ctx.closePath();
    ctx.fillStyle = skin.body.base;
    ctx.fill();
    ctx.strokeStyle = palette.outline;
    ctx.lineWidth = 0.95;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  },
});

// 22. Messy Wet Paint Splatters
registerSkinRenderer('paint_splatters', {
  drawTorso(ctx, skeleton, skin) {
    const cyan = skin.secondary?.base ?? '#3ea8e6';
    const yellow = '#f7c948';
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      drawPaintSplat(ctx, cx - 3.2, topY + 4.2, 2.5, skin.accent.base, '#ffb5bf');
      drawPaintSplat(ctx, cx + 3.0, topY + 7.2, 2.4, cyan, '#bce8ff');
      drawPaintSplat(ctx, cx - 1.2, botY - 3.6, 2.1, yellow, '#fff3b8');
      // Fine flicked paint droplets
      ctx.fillStyle = skin.accent.base;
      ctx.beginPath();
      ctx.arc(cx + rx * 0.5, topY + 2.6, 0.7, 0, Math.PI * 2);
      ctx.arc(cx - rx * 0.6, botY - 2.0, 0.6, 0, Math.PI * 2);
      ctx.fill();
    });
  },
  drawHead(ctx, skeleton, skin, _palette, dir) {
    const cyan = skin.secondary?.base ?? '#3ea8e6';
    const yellow = '#f7c948';
    withHeadClip(ctx, skeleton, (rx, ry) => {
      // Big messy paint splash dripping from top-right of head
      drawPaintSplat(ctx, rx * 0.42, -ry * 0.48, 3.2, cyan, '#c4ecff');
      drawPaintSplat(ctx, -rx * 0.52, -ry * 0.3, 2.4, yellow, '#fff4bd');
      drawPaintSplat(ctx, dir === 'side' ? -4.2 : 5.4, ry * 0.35, 2.1, skin.accent.base, '#ffb5bf');
    });
  },
});

// 23. "Ugly-Cute" Fuzzy Monster Suit (Labubu-inspired)
registerSkinRenderer('fuzzy_monster', {
  drawTorso(ctx, skeleton, skin, palette, dir) {
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      // Shaggy monster fur tufts
      ctx.strokeStyle = skin.body.shadow;
      ctx.lineWidth = 0.8;
      ctx.lineCap = 'round';
      for (let y = topY + 2.5; y < botY - 1; y += 3.0) {
        for (let x = cx - rx + 1; x <= cx + rx - 1; x += 3.4) {
          ctx.beginPath();
          ctx.moveTo(x - 0.8, y);
          ctx.lineTo(x, y + 1.4);
          ctx.lineTo(x + 0.8, y);
          ctx.stroke();
        }
      }
      if (dir !== 'up') {
        const bx = dir === 'side' ? cx + 2.6 : cx;
        ctx.beginPath();
        ctx.ellipse(bx, (topY + botY) * 0.5 + 1.0, dir === 'side' ? 3.2 : rx * 0.58, 4.6, 0, 0, Math.PI * 2);
        ctx.fillStyle = skin.secondary?.base ?? '#69c9b0';
        ctx.fill();
        ctx.strokeStyle = palette.outline;
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }
    });
  },
  drawHead(ctx, skeleton, skin, palette, dir) {
    withHeadClip(ctx, skeleton, (rx, ry) => {
      if (dir === 'up') {
        return;
      }
      // Scalloped plush hood opening around the vinyl-toy face
      const ox = dir === 'side' ? 3.4 : 0;
      ctx.beginPath();
      ctx.ellipse(ox, 1.0, dir === 'side' ? 6.0 : rx * 0.76, ry * 0.68, 0, 0, Math.PI * 2);
      ctx.fillStyle = skin.accent.base;
      ctx.fill();
      ctx.strokeStyle = palette.outline;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Signature mischievous wide toothy grin along lower face
      const gx = dir === 'side' ? 4.4 : 0;
      const gw = dir === 'side' ? 4.0 : 6.2;
      ctx.strokeStyle = palette.outline;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(gx - gw, 3.8);
      ctx.quadraticCurveTo(gx, 5.6, gx + gw, 3.8);
      ctx.stroke();

      // Tiny sharp triangular monster teeth along the grin
      ctx.fillStyle = '#ffffff';
      const teeth = dir === 'side' ? 3 : 5;
      for (let i = 0; i < teeth; i += 1) {
        const t = (i + 0.5) / teeth;
        const tx = gx - gw + t * (gw * 2);
        ctx.beginPath();
        ctx.moveTo(tx - 0.9, 4.2);
        ctx.lineTo(tx, 5.8);
        ctx.lineTo(tx + 0.9, 4.2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = palette.outline;
        ctx.lineWidth = 0.55;
        ctx.stroke();
      }
    });
  },
  drawHeadOverlay(ctx, skeleton, skin, palette, dir) {
    // Tall pointed fuzzy rabbit-gremlin ears
    const { x: hx, y: hy } = skeleton.headCenter;
    const ry = skeleton.headRy;
    const o = palette.outline;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(skeleton.headTilt);

    const drawMonsterEar = (ex: number, rot: number): void => {
      ctx.save();
      ctx.translate(ex, -ry + 1.0);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.moveTo(-2.4, 2.2);
      ctx.quadraticCurveTo(-2.6, -2.5, 0, -5.6);
      ctx.quadraticCurveTo(2.6, -2.5, 2.4, 2.2);
      ctx.closePath();
      ctx.fillStyle = skin.body.base;
      ctx.fill();
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.95;
      ctx.lineJoin = 'round';
      ctx.stroke();
      // Inner ear
      ctx.beginPath();
      ctx.moveTo(-1.0, 1.4);
      ctx.lineTo(0, -3.4);
      ctx.lineTo(1.0, 1.4);
      ctx.closePath();
      ctx.fillStyle = skin.accent.base;
      ctx.fill();
      ctx.restore();
    };

    if (dir === 'side') {
      drawMonsterEar(-2.2, -0.32);
    } else {
      drawMonsterEar(-5.6, -0.18);
      drawMonsterEar(5.6, 0.18);
    }
    ctx.restore();
  },
});

// 24. Liquid Chrome / Y2K Silver Metal
registerSkinRenderer('liquid_chrome', {
  drawTorso(ctx, skeleton, skin) {
    const dark = skin.secondary?.base ?? '#46546b';
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      const h = botY - topY;
      // High-contrast horizon reflection bands (sky light -> dark horizon -> bright bounce)
      ctx.fillStyle = skin.body.light;
      ctx.fillRect(cx - rx - 2, topY - 1, (rx + 2) * 2, h * 0.36);

      // Wavy dark chrome horizon reflection
      ctx.beginPath();
      ctx.moveTo(cx - rx - 2, topY + h * 0.36);
      ctx.quadraticCurveTo(cx - 2.0, topY + h * 0.24, cx + 2.5, topY + h * 0.42);
      ctx.quadraticCurveTo(cx + 5.5, topY + h * 0.52, cx + rx + 2, topY + h * 0.34);
      ctx.lineTo(cx + rx + 2, topY + h * 0.68);
      ctx.quadraticCurveTo(cx, topY + h * 0.8, cx - rx - 2, topY + h * 0.64);
      ctx.closePath();
      ctx.fillStyle = dark;
      ctx.fill();

      // Razor-sharp white Y2K specular streak
      ctx.beginPath();
      ctx.ellipse(cx - 2.8, topY + h * 0.22, 3.6, 1.1, -0.18, 0, Math.PI * 2);
      ctx.fillStyle = skin.accent.base;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + 2.2, botY - 2.2, 3.4, 0.9, 0.12, 0, Math.PI * 2);
      ctx.fillStyle = skin.body.light;
      ctx.fill();
    });
  },
  drawHead(ctx, skeleton, skin) {
    const dark = skin.secondary?.base ?? '#46546b';
    withHeadClip(ctx, skeleton, (rx, ry) => {
      // Bright metallic sky dome
      ctx.fillStyle = skin.body.light;
      ctx.fillRect(-rx - 2, -ry - 2, (rx + 2) * 2, ry * 0.9);

      // Curved liquid-mercury dark reflection band
      ctx.beginPath();
      ctx.moveTo(-rx - 2, -0.8);
      ctx.quadraticCurveTo(-3.0, -3.4, 2.8, -0.6);
      ctx.quadraticCurveTo(7.5, 1.4, rx + 2, -1.4);
      ctx.lineTo(rx + 2, 4.6);
      ctx.quadraticCurveTo(0, 2.2, -rx - 2, 5.2);
      ctx.closePath();
      ctx.fillStyle = dark;
      ctx.fill();

      // Crisp specular highlight + Y2K chrome star glint
      ctx.fillStyle = skin.accent.base;
      ctx.beginPath();
      ctx.ellipse(-4.4, -5.2, 3.6, 1.5, -0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(4.8, -7.2);
      ctx.lineTo(5.2, -5.4);
      ctx.lineTo(7.0, -5.0);
      ctx.lineTo(5.2, -4.6);
      ctx.lineTo(4.8, -2.8);
      ctx.lineTo(4.4, -4.6);
      ctx.lineTo(2.6, -5.0);
      ctx.lineTo(4.4, -5.4);
      ctx.closePath();
      ctx.fill();
    });
  },
});

// 25. Oversized Baggy Streetwear Hoodie
registerSkinRenderer('streetwear_hoodie', {
  drawTorsoOverlay(ctx, skeleton, skin, palette, dir) {
    const cx = skeleton.torsoCenter.x;
    const topY = skeleton.torsoTop.y;
    const botY = skeleton.torsoBottom.y;
    const rx = skeleton.torsoBellyRx + 1.5;
    const o = palette.outline;
    const cord = skin.secondary?.base ?? '#e6e4dc';

    ctx.save();
    ctx.translate(cx, skeleton.torsoCenter.y);
    ctx.rotate(skeleton.torsoTilt);
    ctx.translate(-cx, -skeleton.torsoCenter.y);

    // Oversized boxy hoodie body + ribbed hem
    drawCelRoundedRect(ctx, cx - rx, topY - 0.5, rx * 2, botY - topY + 2.2, 3.4, skin.body, o, OUTLINE_W);
    drawCelRoundedRect(ctx, cx - rx + 0.5, botY - 1.2, (rx - 0.5) * 2, 2.4, 1.0, skin.body, o, 0.85);

    if (dir === 'down') {
      // Kangaroo front pocket
      drawCelRoundedRect(ctx, cx - 5.2, botY - 6.0, 10.4, 4.8, 1.4, skin.body, o, 0.85);
      // Graphic streetwear chest box logo
      drawCelRoundedRect(ctx, cx - 3.6, topY + 3.0, 7.2, 2.6, 0.6, skin.accent, o, 0.7);
      // Dangling hoodie drawstrings
      ctx.strokeStyle = cord;
      ctx.lineWidth = 0.95;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 2.0, topY + 0.4);
      ctx.lineTo(cx - 2.2, topY + 5.6);
      ctx.moveTo(cx + 2.0, topY + 0.4);
      ctx.lineTo(cx + 2.2, topY + 6.4);
      ctx.stroke();
    } else if (dir === 'up') {
      // Bold streetwear back graphic diamond
      ctx.save();
      ctx.translate(cx, topY + 6.6);
      ctx.rotate(Math.PI / 4);
      drawCelRoundedRect(ctx, -2.8, -2.8, 5.6, 5.6, 0.6, skin.accent, o, 0.8);
      ctx.restore();
    } else {
      // Side kangaroo pocket seam
      drawCelRoundedRect(ctx, cx + 1.0, botY - 5.8, 5.6, 4.4, 1.2, skin.body, o, 0.8);
    }

    ctx.restore();
  },
  drawHead(ctx, skeleton, skin, palette, dir) {
    withHeadClip(ctx, skeleton, (rx, ry) => {
      if (dir === 'up') {
        // Center hood seam
        ctx.strokeStyle = skin.body.shadow;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(0, -ry);
        ctx.lineTo(0, ry);
        ctx.stroke();
        return;
      }
      // Deep shadowed hood opening framing the face
      const ox = dir === 'side' ? 3.8 : 0;
      ctx.beginPath();
      ctx.ellipse(ox, 1.4, dir === 'side' ? 5.8 : rx * 0.72, ry * 0.68, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#e5e0d8';
      ctx.fill();
      ctx.strokeStyle = palette.outline;
      ctx.lineWidth = 1.0;
      ctx.stroke();
    });
  },
});

// 26. Glitching VHS Static Shader
registerSkinRenderer('vhs_glitch', {
  drawTorso(ctx, skeleton, skin) {
    const cyan = skin.accent.base;
    const magenta = skin.secondary?.base ?? '#ff3877';
    const shift = (skeleton.frame % 3) - 1;
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      // Horizontal VHS scanlines
      ctx.fillStyle = 'rgba(18, 19, 26, 0.34)';
      for (let y = topY; y < botY; y += 2.0) {
        ctx.fillRect(cx - rx - 2, y, (rx + 2) * 2, 0.85);
      }
      // RGB chromatic tracking tears
      ctx.fillStyle = cyan;
      ctx.fillRect(cx - rx - 1 + shift, topY + 3.2, rx * 1.4, 1.5);
      ctx.fillRect(cx - 1 - shift, topY + 9.4, rx * 1.1, 1.2);
      ctx.fillStyle = magenta;
      ctx.fillRect(cx - 2 - shift, topY + 4.4, rx * 1.3, 1.5);
      ctx.fillRect(cx - rx + shift, topY + 10.6, rx * 0.9, 1.1);
      // White static snow bar
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - rx + 1, topY + 6.8, rx * 1.6, 0.9);
    });
  },
  drawHead(ctx, skeleton, skin) {
    const cyan = skin.accent.base;
    const magenta = skin.secondary?.base ?? '#ff3877';
    const shift = (skeleton.frame % 3) - 1;
    withHeadClip(ctx, skeleton, (rx, ry) => {
      ctx.fillStyle = 'rgba(18, 19, 26, 0.3)';
      for (let y = -ry; y < ry; y += 2.1) {
        ctx.fillRect(-rx - 2, y, (rx + 2) * 2, 0.85);
      }
      // Glitch offset color bars
      ctx.fillStyle = cyan;
      ctx.fillRect(-rx + shift * 1.5, -5.2, rx * 1.5, 1.6);
      ctx.fillStyle = magenta;
      ctx.fillRect(-3.0 - shift * 1.5, -3.8, rx * 1.2, 1.6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-rx + 2, 3.8, rx * 1.3, 1.1);
    });
  },
});

// 27. Retro Low-Poly PS1 Texture
registerSkinRenderer('low_poly_ps1', {
  drawTorso(ctx, skeleton, skin, palette) {
    const accent = skin.accent;
    const teal = skin.secondary ?? skin.body;
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      const midY = (topY + botY) * 0.5;
      // Flat-shaded Gouraud-inspired low-poly triangles
      const tris: readonly [readonly [number, number][], string][] = [
        [[[cx - rx, topY], [cx, topY], [cx - 2, midY]], skin.body.light],
        [[[cx, topY], [cx + rx, topY], [cx + 2, midY]], skin.body.base],
        [[[cx - 2, midY], [cx, topY], [cx + 2, midY]], accent.base],
        [[[cx - rx, topY], [cx - 2, midY], [cx - rx, botY]], skin.body.shadow],
        [[[cx + rx, topY], [cx + rx, botY], [cx + 2, midY]], teal.shadow],
        [[[cx - 2, midY], [cx + 2, midY], [cx, botY]], teal.base],
        [[[cx - rx, botY], [cx - 2, midY], [cx, botY]], skin.body.base],
        [[[cx + 2, midY], [cx + rx, botY], [cx, botY]], skin.body.shadow],
      ];
      ctx.strokeStyle = palette.outline;
      ctx.lineWidth = 0.45;
      for (let i = 0; i < tris.length; i += 1) {
        const [pts, color] = tris[i]!;
        ctx.beginPath();
        ctx.moveTo(pts[0]![0], pts[0]![1]);
        ctx.lineTo(pts[1]![0], pts[1]![1]);
        ctx.lineTo(pts[2]![0], pts[2]![1]);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.stroke();
      }
    });
  },
  drawHead(ctx, skeleton, skin, palette) {
    const accent = skin.accent;
    withHeadClip(ctx, skeleton, (rx, ry) => {
      const tris: readonly [readonly [number, number][], string][] = [
        [[[-rx, -ry], [0, -ry], [-4, -1]], skin.body.light],
        [[[0, -ry], [rx, -ry], [4, -1]], skin.body.base],
        [[[-4, -1], [0, -ry], [4, -1]], accent.light],
        [[[-rx, -ry], [-4, -1], [-rx, ry]], skin.body.shadow],
        [[[4, -1], [rx, -ry], [rx, ry]], skin.body.shadow],
        [[[-4, -1], [4, -1], [0, 5]], skin.body.light],
        [[[-rx, ry], [-4, -1], [0, 5]], skin.body.base],
        [[[4, -1], [rx, ry], [0, 5]], skin.body.shadow],
        [[[-rx, ry], [0, 5], [rx, ry]], skin.body.shadow],
      ];
      ctx.strokeStyle = palette.outline;
      ctx.lineWidth = 0.45;
      for (let i = 0; i < tris.length; i += 1) {
        const [pts, color] = tris[i]!;
        ctx.beginPath();
        ctx.moveTo(pts[0]![0], pts[0]![1]);
        ctx.lineTo(pts[1]![0], pts[1]![1]);
        ctx.lineTo(pts[2]![0], pts[2]![1]);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.stroke();
      }
    });
  },
});

// 28. Iridescent Holographic Foil
registerSkinRenderer('holo_foil', {
  drawTorso(ctx, skeleton, skin) {
    const cyan = skin.accent.base;
    const gold = skin.secondary?.base ?? '#ffe28a';
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      // Diagonal prismatic rainbow foil ribbons
      ctx.save();
      ctx.translate(cx, (topY + botY) * 0.5);
      ctx.rotate(-0.48);
      ctx.fillStyle = cyan;
      ctx.fillRect(-rx - 6, -7.5, (rx + 6) * 2, 3.6);
      ctx.fillStyle = '#f5a8d8';
      ctx.fillRect(-rx - 6, -3.9, (rx + 6) * 2, 3.4);
      ctx.fillStyle = gold;
      ctx.fillRect(-rx - 6, -0.5, (rx + 6) * 2, 3.2);
      ctx.fillStyle = '#a8f0c6';
      ctx.fillRect(-rx - 6, 2.7, (rx + 6) * 2, 3.4);
      // Bright foil sheen bar
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(-rx - 6, -2.0, (rx + 6) * 2, 1.3);
      ctx.restore();
    });
  },
  drawHead(ctx, skeleton, skin) {
    const cyan = skin.accent.base;
    const gold = skin.secondary?.base ?? '#ffe28a';
    withHeadClip(ctx, skeleton, (rx, ry) => {
      ctx.save();
      ctx.rotate(-0.45);
      ctx.fillStyle = cyan;
      ctx.fillRect(-rx - 6, -ry, (rx + 6) * 2, 5.2);
      ctx.fillStyle = '#f5a8d8';
      ctx.fillRect(-rx - 6, -ry + 5.2, (rx + 6) * 2, 4.8);
      ctx.fillStyle = gold;
      ctx.fillRect(-rx - 6, -ry + 10.0, (rx + 6) * 2, 4.6);
      ctx.fillStyle = '#a8f0c6';
      ctx.fillRect(-rx - 6, -ry + 14.6, (rx + 6) * 2, 6.0);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
      ctx.fillRect(-rx - 6, -3.0, (rx + 6) * 2, 1.8);
      ctx.restore();
    });
  },
});

// 29. Thermal Heat-Map Vision
registerSkinRenderer('thermal_vision', {
  drawTorso(ctx, skeleton, skin) {
    const hot = skin.accent.base;
    const core = skin.secondary?.base ?? '#ffe24d';
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      const cy = (topY + botY) * 0.5;
      // Concentric infrared heat contours (indigo -> magenta -> orange -> yellow-white core)
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.85, 6.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#8c288c';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx, cy - 0.4, rx * 0.65, 4.8, 0, 0, Math.PI * 2);
      ctx.fillStyle = hot;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx, cy - 0.6, rx * 0.42, 3.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#ff9429';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx, cy - 0.8, rx * 0.24, 1.9, 0, 0, Math.PI * 2);
      ctx.fillStyle = core;
      ctx.fill();
    });
  },
  drawHead(ctx, skeleton, skin) {
    const hot = skin.accent.base;
    const core = skin.secondary?.base ?? '#ffe24d';
    withHeadClip(ctx, skeleton, (rx, ry) => {
      ctx.beginPath();
      ctx.ellipse(0, 0.4, rx * 0.84, ry * 0.82, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#8c288c';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 0.6, rx * 0.64, ry * 0.62, 0, 0, Math.PI * 2);
      ctx.fillStyle = hot;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 0.8, rx * 0.42, ry * 0.4, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#ff9429';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 0.8, rx * 0.22, ry * 0.22, 0, 0, Math.PI * 2);
      ctx.fillStyle = core;
      ctx.fill();
    });
  },
});

// 30. Pastel "Coquette" Ribbon Outfit
registerSkinRenderer('coquette_ribbon', {
  drawTorso(ctx, skeleton, skin) {
    withTorsoClip(ctx, skeleton, (cx, topY, botY, rx) => {
      // Soft pink corset-style vertical satin panels
      ctx.fillStyle = skin.accent.light;
      ctx.fillRect(cx - 2.6, topY, 5.2, botY - topY);

      // Delicate scalloped white lace trim along bottom hem
      ctx.fillStyle = '#ffffff';
      for (let x = cx - rx; x <= cx + rx; x += 2.6) {
        ctx.beginPath();
        ctx.arc(x, botY - 0.6, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  },
  drawTorsoOverlay(ctx, skeleton, skin, palette, dir) {
    if (dir === 'up') {
      drawCoquetteBow(
        ctx,
        skeleton.torsoCenter.x,
        skeleton.torsoBottom.y - 3.6,
        1.1,
        skin.accent.base,
        skin.accent.shadow,
        palette.outline
      );
      return;
    }
    const cx = dir === 'side' ? skeleton.torsoCenter.x + 3.2 : skeleton.torsoCenter.x;
    drawCoquetteBow(
      ctx,
      cx,
      skeleton.torsoTop.y + 3.2,
      0.95,
      skin.accent.base,
      skin.accent.shadow,
      palette.outline
    );
  },
  drawHeadOverlay(ctx, skeleton, skin, palette, dir) {
    // Dainty twin coquette satin bows perched on the temples
    const { x: hx, y: hy } = skeleton.headCenter;
    const rx = skeleton.headRx;
    const ry = skeleton.headRy;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(skeleton.headTilt);

    if (dir === 'side') {
      drawCoquetteBow(ctx, -2.0, -ry + 2.0, 1.05, skin.accent.base, skin.accent.shadow, palette.outline);
    } else {
      drawCoquetteBow(ctx, -rx * 0.62, -ry + 2.4, 0.92, skin.accent.base, skin.accent.shadow, palette.outline);
      drawCoquetteBow(ctx, rx * 0.62, -ry + 2.4, 0.92, skin.accent.base, skin.accent.shadow, palette.outline);
    }
    ctx.restore();
  },
});
