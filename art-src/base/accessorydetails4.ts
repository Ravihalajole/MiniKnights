// base/accessoryDetailsBatch3.ts — Batch 3 (Accessories 21–30)

import {
  type DetailedAccessoryDef,
  registerAccessoryRenderer,
  withAccHeadTransform,
  withAccTorsoTransform,
} from './accessoryDetails';
import {
  OUTLINE_W,
  drawCelCapsule,
  drawCelEllipse,
  drawCelRoundedRect,
  roundedRectPath,
} from './shapes';

// ============================================================================
// BATCH 3 CATALOG (ACCESSORIES 21–30)
// ============================================================================

export const ACCESSORIES_BATCH_3: readonly DetailedAccessoryDef[] = [
  {
    id: 121,
    name: 'Retail Price Tag',
    rarity: 'common',
    unlockLevel: 2,
    patternId: 'retail_price_tag',
    primary: { base: '#faf5e6', shadow: '#ded5bd', light: '#ffffff' },
    accent: { base: '#e84a5f', shadow: '#bd2f42', light: '#ff8090' },
  },
  {
    id: 122,
    name: 'Hip Frying Pan',
    rarity: 'rare',
    unlockLevel: 6,
    patternId: 'hip_frying_pan',
    primary: { base: '#40444f', shadow: '#262930', light: '#636878' },
    accent: { base: '#946846', shadow: '#6b482d', light: '#b58660' },
  },
  {
    id: 123,
    name: 'Floating Speech Bubble',
    rarity: 'rare',
    unlockLevel: 5,
    patternId: 'speech_bubble',
    primary: { base: '#ffffff', shadow: '#dfe4eb', light: '#ffffff' },
    accent: { base: '#2b272e', shadow: '#141217', light: '#4e4854' },
  },
  {
    id: 124,
    name: 'Y2K Speed Sunglasses',
    rarity: 'rare',
    unlockLevel: 7,
    patternId: 'y2k_speed_shades',
    primary: { base: '#c4cdd9', shadow: '#8c96a6', light: '#eef3fa' },
    accent: { base: '#3de0ff', shadow: '#14a6c4', light: '#b3f5ff' },
    secondary: { base: '#ff4da6', shadow: '#c72676', light: '#ff99cc' },
  },
  {
    id: 125,
    name: 'Giant Satin Bow',
    rarity: 'rare',
    unlockLevel: 4,
    patternId: 'giant_satin_bow',
    primary: { base: '#ff8cb0', shadow: '#d66086', light: '#ffc2d6' },
    accent: { base: '#ffe0eb', shadow: '#e0b4c4', light: '#ffffff' },
  },
  {
    id: 126,
    name: 'Shoulder Mini-Me',
    rarity: 'epic',
    unlockLevel: 12,
    patternId: 'shoulder_mini_me',
    primary: { base: '#e5e0d8', shadow: '#cbc4b8', light: '#f5f2ec' },
    accent: { base: '#7d736a', shadow: '#5b534c', light: '#9c9288' },
  },
  {
    id: 127,
    name: 'Low Tiny Sunglasses',
    rarity: 'common',
    unlockLevel: 3,
    patternId: 'tiny_low_shades',
    primary: { base: '#222026', shadow: '#0e0d12', light: '#44404d' },
    accent: { base: '#ff4f79', shadow: '#cc2950', light: '#ff94ad' },
  },
  {
    id: 128,
    name: 'Cyberpunk Neon Visor',
    rarity: 'epic',
    unlockLevel: 11,
    patternId: 'cyber_neon_visor',
    primary: { base: '#252836', shadow: '#13151f', light: '#444963' },
    accent: { base: '#3df5ff', shadow: '#14b8c4', light: '#b8fcff' },
    secondary: { base: '#ff38a8', shadow: '#c41679', light: '#ff94d1' },
  },
  {
    id: 129,
    name: 'Chunky Puffer Beanie',
    rarity: 'common',
    unlockLevel: 3,
    patternId: 'puffer_beanie',
    primary: { base: '#5d8a6e', shadow: '#3e664d', light: '#82b394' },
    accent: { base: '#f0e6d2', shadow: '#cfc2a9', light: '#ffffff' },
  },
  {
    id: 130,
    name: 'Floating Buffering Ring',
    rarity: 'epic',
    unlockLevel: 10,
    patternId: 'floating_buffering',
    primary: { base: '#4de3ff', shadow: '#1fb5d1', light: '#b8f5ff' },
    accent: { base: '#7c8799', shadow: '#525b6b', light: '#aeb8c7' },
  },
];

// ============================================================================
// BATCH 3 RENDERERS (ACCESSORIES 21–30)
// ============================================================================

// 21. Retail price tag still hanging off the head
registerAccessoryRenderer('retail_price_tag', {
  drawFront(ctx, skeleton, acc, palette, dir) {
    const o = palette.outline;
    const sway = skeleton.state === 'walk' && skeleton.frame % 2 === 1 ? 0.14 : -0.05;
    withAccHeadTransform(ctx, skeleton, (rx, ry) => {
      const anchorX = dir === 'side' ? -rx * 0.62 : rx * 0.78;
      const anchorY = -ry * 0.52;

      ctx.save();
      ctx.translate(anchorX, anchorY);
      ctx.rotate(sway + (dir === 'side' ? 0.15 : -0.12));

      // Thin plastic fastener loop
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(1.8, 2.2);
      ctx.stroke();

      // Cardboard retail tag hanging downward
      ctx.translate(2.0, 2.2);
      ctx.beginPath();
      ctx.moveTo(-1.2, 0);
      ctx.lineTo(1.2, 0);
      ctx.lineTo(2.4, 1.8);
      ctx.lineTo(2.4, 7.0);
      ctx.lineTo(-2.4, 7.0);
      ctx.lineTo(-2.4, 1.8);
      ctx.closePath();
      ctx.fillStyle = acc.primary.base;
      ctx.fill();
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.8;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Red clearance sticker + barcode lines
      ctx.fillStyle = acc.accent.base;
      ctx.fillRect(-1.7, 2.2, 3.4, 1.8);
      ctx.fillStyle = o;
      ctx.fillRect(-1.5, 4.8, 0.55, 1.5);
      ctx.fillRect(-0.5, 4.8, 0.85, 1.5);
      ctx.fillRect(0.8, 4.8, 0.6, 1.5);
      ctx.restore();
    });
  },
});

// 22. Cast-iron frying pan strapped to the hip
registerAccessoryRenderer('hip_frying_pan', {
  drawFront(ctx, skeleton, acc, palette, dir) {
    const o = palette.outline;
    withAccTorsoTransform(ctx, skeleton, (cx, _topY, botY, bellyRx) => {
      const px = dir === 'side' ? cx - 1.8 : cx + bellyRx + 1.2;
      const py = botY - 1.2;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(dir === 'side' ? 0.35 : 0.25);

      // Cast-iron handle sticking upward
      drawCelCapsule(ctx, 0, -2.5, 0, -7.8, 0.9, acc.primary, o, 0.8);
      // Leather hip strap loop
      drawCelRoundedRect(ctx, -1.5, -5.2, 3.0, 1.5, 0.5, acc.accent, o, 0.65);

      // Heavy round cast-iron skillet body
      drawCelEllipse(ctx, 0, 0, 4.2, 4.0, acc.primary, o, 0.95);
      // Recessed cooking surface rim
      ctx.strokeStyle = acc.primary.shadow;
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.8, 2.6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });
  },
});

// 23. Floating speech bubble above head ("AFK", "Cooked", "No Cap")
registerAccessoryRenderer('speech_bubble', {
  drawFront(ctx, skeleton, acc, palette) {
    const o = palette.outline;
    const hover = skeleton.frame % 2 === 0 ? 0 : -0.6;
    withAccHeadTransform(ctx, skeleton, (_rx, ry) => {
      const bx = 2.0;
      const by = -ry - 6.8 + hover;
      const bw = 13.6;
      const bh = 6.2;

      // Crisp speech bubble pill + tail
      ctx.save();
      roundedRectPath(ctx, bx - bw * 0.5, by - bh * 0.5, bw, bh, 2.4);
      ctx.fillStyle = acc.primary.base;
      ctx.fill();
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Tail triangle pointing down to head
      ctx.beginPath();
      ctx.moveTo(bx - 2.4, by + bh * 0.5 - 0.3);
      ctx.lineTo(bx - 4.0, by + bh * 0.5 + 2.2);
      ctx.lineTo(bx - 0.4, by + bh * 0.5 - 0.3);
      ctx.closePath();
      ctx.fillStyle = acc.primary.base;
      ctx.fill();
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.85;
      ctx.lineJoin = 'round';
      ctx.stroke();
      // Cover seam line
      ctx.fillStyle = acc.primary.base;
      ctx.fillRect(bx - 2.3, by + bh * 0.5 - 0.9, 2.0, 1.0);

      // Clean vector "AFK" lettering inside bubble (deterministic, no font variance)
      ctx.strokeStyle = acc.accent.base;
      ctx.lineWidth = 0.85;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const ty = by + 1.3;
      // A
      ctx.beginPath();
      ctx.moveTo(bx - 4.8, ty);
      ctx.lineTo(bx - 3.6, ty - 2.8);
      ctx.lineTo(bx - 2.4, ty);
      ctx.moveTo(bx - 4.4, ty - 1.0);
      ctx.lineTo(bx - 2.8, ty - 1.0);
      // F
      ctx.moveTo(bx - 1.0, ty);
      ctx.lineTo(bx - 1.0, ty - 2.8);
      ctx.lineTo(bx + 0.9, ty - 2.8);
      ctx.moveTo(bx - 1.0, ty - 1.4);
      ctx.lineTo(bx + 0.5, ty - 1.4);
      // K
      ctx.moveTo(bx + 2.2, ty);
      ctx.lineTo(bx + 2.2, ty - 2.8);
      ctx.moveTo(bx + 4.3, ty - 2.8);
      ctx.lineTo(bx + 2.3, ty - 1.3);
      ctx.lineTo(bx + 4.4, ty);
      ctx.stroke();

      ctx.restore();
    });
  },
});

// 24. Y2K wrap-around speed sunglasses
registerAccessoryRenderer('y2k_speed_shades', {
  drawFront(ctx, skeleton, acc, palette, dir) {
    if (dir === 'up') {
      return;
    }
    const o = palette.outline;
    const pink = acc.secondary?.base ?? '#ff4da6';
    withAccHeadTransform(ctx, skeleton, (rx) => {
      ctx.save();
      if (dir === 'side') {
        // Aerodynamic swept side shield lens
        ctx.beginPath();
        ctx.moveTo(rx * 0.96, -1.6);
        ctx.quadraticCurveTo(5.0, -2.4, 0.2, -1.2);
        ctx.lineTo(-3.2, -0.8);
        ctx.lineTo(-3.2, 0.4);
        ctx.lineTo(0.8, 0.8);
        ctx.quadraticCurveTo(5.6, 2.2, rx * 0.92, 0.9);
        ctx.closePath();
        ctx.fillStyle = acc.accent.base;
        ctx.fill();
        ctx.strokeStyle = acc.primary.base;
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.strokeStyle = o;
        ctx.lineWidth = 0.6;
        ctx.stroke();
      } else {
        // Wrap-around mirrored silver-frame speed visor
        ctx.beginPath();
        ctx.moveTo(-rx * 0.94, -1.4);
        ctx.quadraticCurveTo(0, -3.0, rx * 0.94, -1.4);
        ctx.lineTo(rx * 0.82, 1.4);
        ctx.quadraticCurveTo(3.8, 2.4, 0, 0.8);
        ctx.quadraticCurveTo(-3.8, 2.4, -rx * 0.82, 1.4);
        ctx.closePath();
        ctx.fillStyle = acc.accent.base;
        ctx.fill();

        // Diagonal Y2K iridescent reflection band
        ctx.save();
        ctx.clip();
        ctx.fillStyle = pink;
        ctx.fillRect(-rx, 0.2, rx * 2, 2.2);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(-6.0, -3.0);
        ctx.lineTo(-3.6, -3.0);
        ctx.lineTo(-5.4, 3.0);
        ctx.lineTo(-7.8, 3.0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        ctx.strokeStyle = acc.primary.base;
        ctx.lineWidth = 1.25;
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.strokeStyle = o;
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }
      ctx.restore();
    });
  },
});

// 25. Giant oversized satin bow
registerAccessoryRenderer('giant_satin_bow', {
  drawFront(ctx, skeleton, acc, palette, dir) {
    const o = palette.outline;
    withAccHeadTransform(ctx, skeleton, (_rx, ry) => {
      const y = -ry - 0.6;
      ctx.save();
      ctx.translate(dir === 'side' ? -1.0 : 0, y);

      // Oversized puffy satin loops
      for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(side * 4.2, -5.8, side * 11.4, -4.4, side * 10.6, 0.6);
        ctx.bezierCurveTo(side * 10.0, 4.6, side * 4.4, 3.6, 0, 0.8);
        ctx.closePath();
        ctx.fillStyle = acc.primary.base;
        ctx.fill();
        ctx.strokeStyle = o;
        ctx.lineWidth = OUTLINE_W;
        ctx.lineJoin = 'round';
        ctx.stroke();

        // Inner satin fold crease
        ctx.strokeStyle = acc.primary.shadow;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(side * 1.8, 0.2);
        ctx.quadraticCurveTo(side * 5.2, -0.8, side * 7.2, 0.4);
        ctx.stroke();
      }

      // Big rounded center knot
      drawCelEllipse(ctx, 0, 0.4, 2.4, 2.1, acc.primary, o, 0.95);
      ctx.restore();
    });
  },
});

// 26. Tiny "mini-me" companion on the shoulder
registerAccessoryRenderer('shoulder_mini_me', {
  drawFront(ctx, skeleton, acc, palette, dir) {
    const o = palette.outline;
    const anchor = dir === 'side' ? skeleton.rightShoulder : skeleton.rightShoulder;
    const mx = dir === 'side' ? anchor.x - 1.6 : anchor.x + 1.8;
    const my = anchor.y - 2.6;

    ctx.save();
    // Mini mannequin torso + tiny harness dot
    drawCelRoundedRect(ctx, mx - 1.7, my - 0.2, 3.4, 3.2, 1.3, palette.body, o, 0.75);
    ctx.fillStyle = acc.accent.base;
    ctx.fillRect(mx - 1.1, my + 0.1, 0.65, 2.5);
    ctx.fillRect(mx + 0.45, my + 0.1, 0.65, 2.5);

    // Oversized chibi mini-me egg head
    drawCelEllipse(ctx, mx, my - 2.2, 2.5, 2.2, palette.body, o, 0.8);
    if (dir !== 'up') {
      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.arc(mx - 0.85, my - 2.1, 0.35, 0, Math.PI * 2);
      ctx.arc(mx + 0.85, my - 2.1, 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },
});

// 27. Tiny sunglasses perched low on the nose
registerAccessoryRenderer('tiny_low_shades', {
  drawFront(ctx, skeleton, acc, palette, dir) {
    if (dir === 'up') {
      return;
    }
    const o = palette.outline;
    withAccHeadTransform(ctx, skeleton, () => {
      const y = 1.9; // Perched dramatically low on the nose
      if (dir === 'side') {
        drawCelRoundedRect(ctx, 3.2, y - 0.9, 4.4, 1.8, 0.7, acc.accent, o, 0.8);
        ctx.strokeStyle = acc.primary.base;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(3.2, y - 0.3);
        ctx.lineTo(-1.8, y - 0.8);
        ctx.stroke();
      } else {
        drawCelRoundedRect(ctx, -6.2, y - 0.9, 4.8, 1.8, 0.7, acc.accent, o, 0.8);
        drawCelRoundedRect(ctx, 1.4, y - 0.9, 4.8, 1.8, 0.7, acc.accent, o, 0.8);
        ctx.strokeStyle = o;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(-1.4, y - 0.2);
        ctx.lineTo(1.4, y - 0.2);
        ctx.stroke();
      }
    });
  },
});

// 28. Glowing cyberpunk neon visor
registerAccessoryRenderer('cyber_neon_visor', {
  drawFront(ctx, skeleton, acc, palette, dir) {
    if (dir === 'up') {
      return;
    }
    const o = palette.outline;
    const magenta = acc.secondary?.base ?? '#ff38a8';
    withAccHeadTransform(ctx, skeleton, (rx) => {
      const vx = dir === 'side' ? 0.4 : -rx * 0.92;
      const vw = dir === 'side' ? rx * 0.98 : rx * 1.84;

      // Soft neon bloom aura
      ctx.save();
      ctx.globalAlpha = 0.3;
      roundedRectPath(ctx, vx - 0.8, -2.5, vw + 1.6, 5.2, 2.0);
      ctx.fillStyle = acc.accent.base;
      ctx.fill();
      ctx.restore();

      // Dark tech housing
      drawCelRoundedRect(ctx, vx, -1.9, vw, 4.0, 1.5, acc.primary, o, 0.95);

      // Glowing cyan HUD slit + magenta corner indicator
      roundedRectPath(ctx, vx + 1.1, -0.9, vw - 2.2, 2.0, 0.8);
      ctx.fillStyle = acc.accent.base;
      ctx.fill();

      ctx.fillStyle = magenta;
      ctx.fillRect(vx + vw - 3.2, -0.5, 1.4, 1.2);
    });
  },
});

// 29. Oversized chunky puffer beanie
registerAccessoryRenderer('puffer_beanie', {
  drawFront(ctx, skeleton, acc, palette) {
    const o = palette.outline;
    withAccHeadTransform(ctx, skeleton, (rx, ry) => {
      // Puffy quilted upper dome
      drawCelEllipse(ctx, 0, -ry * 0.78, rx * 1.06, ry * 0.68, acc.primary, o, OUTLINE_W);

      // Quilted puffer rib seams
      ctx.strokeStyle = acc.primary.shadow;
      ctx.lineWidth = 0.85;
      for (let i = -2; i <= 2; i += 1) {
        const x = i * 3.4;
        ctx.beginPath();
        ctx.moveTo(x, -ry * 1.38);
        ctx.quadraticCurveTo(x * 1.25, -ry * 0.95, x * 1.1, -ry * 0.52);
        ctx.stroke();
      }

      // Extra-thick folded cuff + oversized pom-pom
      drawCelRoundedRect(ctx, -rx * 1.08, -ry * 0.58, rx * 2.16, 4.0, 1.8, acc.primary, o, OUTLINE_W);
      drawCelEllipse(ctx, 0, -ry * 1.42, 3.2, 3.0, acc.accent, o, 0.95);
    });
  },
});

// 30. Floating "buffering..." ring above the head
registerAccessoryRenderer('floating_buffering', {
  drawFront(ctx, skeleton, acc) {
    const spin = skeleton.frame * 0.785;
    withAccHeadTransform(ctx, skeleton, (_rx, ry) => {
      const cx = 0;
      const cy = -ry - 5.2;
      const r = 3.2;

      // Subtle background track ring
      ctx.save();
      ctx.strokeStyle = acc.accent.base;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Rotating bright cyan spinner arc
      ctx.strokeStyle = acc.primary.base;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, r, spin, spin + Math.PI * 1.25);
      ctx.stroke();

      // Leading white spark dot
      const dotX = cx + Math.cos(spin + Math.PI * 1.25) * r;
      const dotY = cy + Math.sin(spin + Math.PI * 1.25) * r;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(dotX, dotY, 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  },
});
