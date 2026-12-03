// base/hairDetailsBatch2.ts — Batch 2 (Hairstyles 11–20)

import {
  type DetailedHairDef,
  drawBackHeadFill,
  drawHairCap,
  registerHairRenderer,
  withHeadTransform,
} from './hairDetails';
import type { ToneRamp } from './palette';
import {
  OUTLINE_W,
  drawCelCapsule,
  drawCelEllipse,
  drawCelRoundedRect,
} from './shapes';

// ============================================================================
// BATCH 2 CATALOG (HAIRSTYLES 11–20)
// ============================================================================

export const HAIR_BATCH_2: readonly DetailedHairDef[] = [
  {
    id: 111,
    name: 'Pastel Ombre Waves',
    rarity: 'epic',
    unlockLevel: 9,
    kind: 'beanie',
    patternId: 'pastel_ombre_waves',
    primary: { base: '#f5b5d8', shadow: '#cf8bb0', light: '#ffd9ee' },
    accent: { base: '#a6d8f5', shadow: '#79b3d6', light: '#d1efff' },
    secondary: { base: '#cdb8f5', shadow: '#a28bd1', light: '#e8ddff' },
  },
  {
    id: 112,
    name: 'Gravity Pompadour',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'cap',
    patternId: 'gravity_pompadour',
    primary: { base: '#2a2838', shadow: '#171521', light: '#4d4a66' },
    accent: { base: '#6f6b91', shadow: '#4b4866', light: '#9a96bf' },
  },
  {
    id: 113,
    name: 'Giant Spiral Curl',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'horns',
    patternId: 'giant_spiral_curl',
    primary: { base: '#e0a94c', shadow: '#b5802b', light: '#f7ca77' },
    accent: { base: '#fff0c4', shadow: '#e0c784', light: '#ffffff' },
  },
  {
    id: 114,
    name: 'Instant Ramen Hair',
    rarity: 'rare',
    unlockLevel: 7,
    kind: 'beanie',
    patternId: 'ramen_hair',
    primary: { base: '#f5d273', shadow: '#cfa846', light: '#ffeba8' },
    accent: { base: '#ffffff', shadow: '#e0d6c8', light: '#ffffff' },
    secondary: { base: '#ff7096', shadow: '#d6496f', light: '#ffa8bf' },
  },
  {
    id: 115,
    name: 'Shiny Bald Gleam',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'none',
    patternId: 'shiny_bald',
    primary: { base: '#ffffff', shadow: '#e6e2dc', light: '#ffffff' },
    accent: { base: '#fff8d6', shadow: '#ebd994', light: '#ffffff' },
  },
  {
    id: 116,
    name: 'Bird Nest & Egg',
    rarity: 'epic',
    unlockLevel: 10,
    kind: 'crown',
    patternId: 'birds_nest',
    primary: { base: '#8c6239', shadow: '#614122', light: '#b08254' },
    accent: { base: '#96e0f5', shadow: '#6bb8cf', light: '#ccf4ff' },
    secondary: { base: '#593b1f', shadow: '#3b2511', light: '#7a5430' },
  },
  {
    id: 117,
    name: 'Chia-Pet Turf',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'beanie',
    patternId: 'chia_turf',
    primary: { base: '#5eb84d', shadow: '#3d8c2f', light: '#8ce07b' },
    accent: { base: '#a8eb6e', shadow: '#7ec445', light: '#d2ffab' },
  },
  {
    id: 118,
    name: 'Traffic-Cone Hair',
    rarity: 'rare',
    unlockLevel: 8,
    kind: 'helm',
    patternId: 'traffic_cone',
    primary: { base: '#ff6d29', shadow: '#cf4c11', light: '#ff9a69' },
    accent: { base: '#f2f5f7', shadow: '#c5cfd6', light: '#ffffff' },
  },
  {
    id: 119,
    name: 'Rainbow Clown Afro',
    rarity: 'epic',
    unlockLevel: 11,
    kind: 'beanie',
    patternId: 'rainbow_clown_afro',
    primary: { base: '#ff5263', shadow: '#cf3040', light: '#ff8a96' },
    accent: { base: '#4dc9ff', shadow: '#289ccf', light: '#99e2ff' },
    secondary: { base: '#ffe047', shadow: '#d6b420', light: '#fff299' },
  },
  {
    id: 120,
    name: 'Upside-Down Broom',
    rarity: 'rare',
    unlockLevel: 7,
    kind: 'helm',
    patternId: 'upside_down_broom',
    primary: { base: '#d9b566', shadow: '#ad893e', light: '#f2d48f' },
    accent: { base: '#c9493e', shadow: '#992d24', light: '#e87268' },
  },
];

// ============================================================================
// BATCH 2 RENDERERS (HAIRSTYLES 11–20)
// ============================================================================

// 11. Pastel ombre long waves
registerHairRenderer('pastel_ombre_waves', {
  drawBack(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    const mid = hair.secondary ?? hair.primary;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      const waveW = dir === 'side' ? rx * 0.95 : rx * 1.18;
      const offsetX = dir === 'side' ? -rx * 0.25 : 0;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(offsetX - waveW, -ry * 0.1);
      ctx.bezierCurveTo(
        offsetX - waveW * 1.15,
        ry * 0.65,
        offsetX - waveW * 0.85,
        ry * 1.15,
        offsetX - waveW * 0.95,
        ry * 1.65
      );
      ctx.quadraticCurveTo(offsetX - waveW * 0.45, ry * 1.92, offsetX, ry * 1.72);
      ctx.quadraticCurveTo(offsetX + waveW * 0.45, ry * 1.92, offsetX + waveW * 0.95, ry * 1.65);
      ctx.bezierCurveTo(
        offsetX + waveW * 0.85,
        ry * 1.15,
        offsetX + waveW * 1.15,
        ry * 0.65,
        offsetX + waveW,
        -ry * 0.1
      );
      ctx.closePath();

      ctx.fillStyle = hair.primary.base;
      ctx.fill();

      // Stepped cel ombre bands (pink -> lavender -> sky blue)
      ctx.save();
      ctx.clip();
      ctx.fillStyle = mid.base;
      ctx.fillRect(offsetX - waveW * 1.3, ry * 0.48, waveW * 2.6, ry * 0.62);
      ctx.fillStyle = hair.accent.base;
      ctx.fillRect(offsetX - waveW * 1.3, ry * 1.05, waveW * 2.6, ry * 0.95);
      // Soft vertical wave highlights
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.fillRect(offsetX - waveW * 0.55, 0, 2.2, ry * 1.8);
      ctx.fillRect(offsetX + waveW * 0.25, 0, 1.8, ry * 1.8);
      ctx.restore();

      ctx.strokeStyle = o;
      ctx.lineWidth = OUTLINE_W;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    });
  },
  drawFront(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      if (dir === 'up') {
        drawBackHeadFill(ctx, rx, ry, hair.primary, o);
      } else {
        drawHairCap(ctx, rx, ry, hair.primary, o, 0.45);
        // Flowing side-swept wave locks framing cheeks
        drawCelCapsule(ctx, -rx * 0.88, -ry * 0.25, -rx * 0.95, ry * 0.72, 1.85, hair.primary, o, 0.9);
        if (dir === 'down') {
          drawCelCapsule(ctx, rx * 0.88, -ry * 0.25, rx * 0.95, ry * 0.72, 1.85, hair.primary, o, 0.9);
        }
      }
    });
  },
});

// 12. Giant gravity-defying pompadour
registerHairRenderer('gravity_pompadour', {
  drawFront(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      if (dir === 'up') {
        drawBackHeadFill(ctx, rx, ry, hair.primary, o);
        drawCelEllipse(ctx, 0, -ry * 0.92, rx * 0.82, 4.4, hair.primary, o, 1.0);
        return;
      }

      // Sleek tapered sides
      drawHairCap(ctx, rx, ry, hair.primary, o, 0.36);

      if (dir === 'side') {
        // Massive forward-jutting rockabilly pompadour wave
        ctx.beginPath();
        ctx.moveTo(-rx * 0.85, -ry * 0.52);
        ctx.bezierCurveTo(-rx * 0.75, -ry * 1.55, rx * 0.7, -ry * 1.82, rx * 1.52, -ry * 1.15);
        ctx.bezierCurveTo(rx * 1.68, -ry * 0.65, rx * 1.05, -ry * 0.35, rx * 0.45, -ry * 0.48);
        ctx.quadraticCurveTo(-rx * 0.2, -ry * 0.55, -rx * 0.85, -ry * 0.52);
        ctx.closePath();
        ctx.fillStyle = hair.primary.base;
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.fillStyle = hair.primary.light;
        ctx.beginPath();
        ctx.ellipse(rx * 0.35, -ry * 1.28, 5.8, 1.6, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = o;
        ctx.lineWidth = OUTLINE_W;
        ctx.lineJoin = 'round';
        ctx.stroke();
      } else {
        // Towering rounded front pompadour crest
        drawCelEllipse(ctx, 0, -ry * 1.04, rx * 0.86, 5.0, hair.primary, o, 1.05);
        // Glossy comb-sweep highlight
        ctx.strokeStyle = hair.accent.light;
        ctx.lineWidth = 1.1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, -ry * 0.92, 5.2, Math.PI * 1.15, Math.PI * 1.65);
        ctx.stroke();
      }
    });
  },
});

// 13. Single giant spiral curl
registerHairRenderer('giant_spiral_curl', {
  drawFront(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      if (dir === 'up') {
        drawBackHeadFill(ctx, rx, ry, hair.primary, o);
      } else {
        drawHairCap(ctx, rx, ry, hair.primary, o, 0.38);
      }

      // Giant bouncy coiled spiral perched right on top of the head
      const cx = dir === 'side' ? 1.8 : 0.6;
      const cy = -ry * 1.15;
      drawCelEllipse(ctx, cx, cy, 4.9, 4.7, hair.primary, o, 1.05);

      // Crisp inner spiral swirl groove
      ctx.strokeStyle = o;
      ctx.lineWidth = 1.05;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let t = 0; t <= 16; t += 1) {
        const ang = t * 0.45;
        const r = 0.5 + t * 0.23;
        const px = cx + Math.cos(ang) * r;
        const py = cy + Math.sin(ang) * r;
        if (t === 0) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
    });
  },
});

// 14. Instant ramen noodle hair
registerHairRenderer('ramen_hair', {
  drawFront(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    const naruto = hair.secondary ?? hair.accent;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      if (dir === 'up') {
        drawBackHeadFill(ctx, rx, ry, hair.primary, o);
      } else {
        drawHairCap(ctx, rx, ry, hair.primary, o, 0.46);
      }

      // Dense wavy crimped ramen noodle block sitting on the crown
      drawCelRoundedRect(ctx, -rx * 0.94, -ry * 1.06, rx * 1.88, 6.2, 2.2, hair.primary, o, 1.0);

      // Crimped noodle squiggles
      ctx.strokeStyle = hair.primary.shadow;
      ctx.lineWidth = 0.9;
      ctx.lineCap = 'round';
      for (let row = 0; row < 3; row += 1) {
        const y = -ry * 0.94 + row * 1.85;
        ctx.beginPath();
        for (let x = -rx * 0.78; x <= rx * 0.78; x += 2.2) {
          ctx.lineTo(x, y + (Math.round(x) % 2 === 0 ? -0.55 : 0.55));
        }
        ctx.stroke();
      }

      // Cute pink-swirl narutomaki fishcake slice tucked on the side
      const nx = dir === 'side' ? 3.0 : 5.4;
      const ny = -ry * 0.85;
      drawCelEllipse(ctx, nx, ny, 2.3, 2.3, hair.accent, o, 0.8);
      ctx.strokeStyle = naruto.base;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.arc(nx, ny, 1.15, 0, Math.PI * 1.65);
      ctx.stroke();
    });
  },
});

// 15. Completely bald with a shiny specular gleam
registerHairRenderer('shiny_bald', {
  drawFront(ctx, skeleton, hair) {
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      // Polished bowling-ball specular ellipse
      ctx.fillStyle = hair.primary.base;
      ctx.beginPath();
      ctx.ellipse(-rx * 0.36, -ry * 0.54, 3.2, 1.55, -0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-rx * 0.58, -ry * 0.3, 0.85, 0, Math.PI * 2);
      ctx.fill();

      // Twinkling 4-point cartoon gleam star
      const sx = -rx * 0.5;
      const sy = -ry * 0.76;
      const r = skeleton.frame % 2 === 0 ? 2.5 : 1.9;
      ctx.beginPath();
      ctx.moveTo(sx, sy - r);
      ctx.quadraticCurveTo(sx, sy, sx + r, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy + r);
      ctx.quadraticCurveTo(sx, sy, sx - r, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy - r);
      ctx.closePath();
      ctx.fillStyle = hair.accent.base;
      ctx.fill();
    });
  },
});

// 16. Literal bird's nest with a tiny egg
registerHairRenderer('birds_nest', {
  drawFront(ctx, skeleton, hair, palette) {
    const o = palette.outline;
    const twig = hair.secondary?.base ?? '#593b1f';
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      // Woven twig nest bowl resting on crown
      drawCelEllipse(ctx, 0, -ry * 0.92, rx * 0.78, 3.2, hair.primary, o, 1.0);

      // Tiny robin-blue speckled egg nestled inside
      drawCelEllipse(ctx, -1.6, -ry * 1.18, 2.0, 2.4, hair.accent, o, 0.85, -0.15);
      drawCelEllipse(ctx, 2.0, -ry * 1.12, 1.85, 2.2, hair.accent, o, 0.85, 0.2);

      // Front rim of woven twigs overlapping bottom of eggs
      drawCelEllipse(ctx, 0, -ry * 0.82, rx * 0.8, 2.2, hair.primary, o, 0.95);

      // Sticking-out stray twigs
      ctx.strokeStyle = twig;
      ctx.lineWidth = 0.95;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-rx * 0.65, -ry * 0.85);
      ctx.lineTo(-rx * 0.95, -ry * 1.08);
      ctx.moveTo(rx * 0.62, -ry * 0.82);
      ctx.lineTo(rx * 0.96, -ry * 1.02);
      ctx.moveTo(-3.2, -ry * 0.8);
      ctx.lineTo(3.4, -ry * 0.74);
      ctx.stroke();
    });
  },
});

// 17. Chia-pet grass turf
registerHairRenderer('chia_turf', {
  drawFront(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      if (dir === 'up') {
        drawBackHeadFill(ctx, rx, ry, hair.primary, o);
      } else {
        drawHairCap(ctx, rx, ry, hair.primary, o, 0.48);
      }

      // Dense spiky chia-grass blades sprouting across the dome
      ctx.fillStyle = hair.accent.base;
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.85;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-rx * 0.86, -ry * 0.56);
      const spikes = 7;
      for (let i = 0; i <= spikes; i += 1) {
        const t = i / spikes;
        const x = -rx * 0.84 + t * (rx * 1.68);
        const archY = -ry * (0.65 + Math.sin(t * Math.PI) * 0.44);
        ctx.lineTo(x, archY - (i % 2 === 0 ? 2.4 : 0.4));
      }
      ctx.lineTo(rx * 0.86, -ry * 0.56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  },
});

// 18. Traffic-cone shaped hair
registerHairRenderer('traffic_cone', {
  drawFront(ctx, skeleton, hair, palette) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      // Base brim sitting on crown
      drawCelRoundedRect(ctx, -rx * 0.78, -ry * 0.86, rx * 1.56, 2.4, 0.9, hair.primary, o, 0.95);

      // Tall tapered safety-orange cone
      ctx.beginPath();
      ctx.moveTo(-rx * 0.62, -ry * 0.84);
      ctx.lineTo(-1.4, -ry * 1.88);
      ctx.quadraticCurveTo(0, -ry * 1.98, 1.4, -ry * 1.88);
      ctx.lineTo(rx * 0.62, -ry * 0.84);
      ctx.closePath();
      ctx.fillStyle = hair.primary.base;
      ctx.fill();

      // Reflective white safety stripes clipped inside cone
      ctx.save();
      ctx.clip();
      ctx.fillStyle = hair.accent.base;
      ctx.fillRect(-rx, -ry * 1.58, rx * 2, 1.9);
      ctx.fillRect(-rx, -ry * 1.2, rx * 2, 1.9);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
      ctx.fillRect(1.5, -ry * 2.0, rx, ry * 1.4);
      ctx.restore();

      ctx.strokeStyle = o;
      ctx.lineWidth = OUTLINE_W;
      ctx.lineJoin = 'round';
      ctx.stroke();
    });
  },
});

// 19. Giant rainbow clown afro
registerHairRenderer('rainbow_clown_afro', {
  drawBack(ctx, skeleton, hair, palette, dir) {
    if (dir === 'up') {
      return;
    }
    const o = palette.outline;
    const yellow = hair.secondary ?? hair.accent;
    const green: ToneRamp = { base: '#59d978', shadow: '#35ad52', light: '#99f5af' };
    const purple: ToneRamp = { base: '#a66bff', shadow: '#7b42d6', light: '#cfa8ff' };
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      drawCelEllipse(ctx, -rx * 0.92, -ry * 0.18, 4.6, 4.4, hair.primary, o, 1.0);
      drawCelEllipse(ctx, rx * 0.92, -ry * 0.18, 4.6, 4.4, purple, o, 1.0);
      drawCelEllipse(ctx, -rx * 0.72, -ry * 0.78, 4.8, 4.4, yellow, o, 1.0);
      drawCelEllipse(ctx, rx * 0.72, -ry * 0.78, 4.8, 4.4, hair.accent, o, 1.0);
      drawCelEllipse(ctx, 0, -ry * 1.06, 5.2, 4.6, green, o, 1.0);
    });
  },
  drawFront(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    const yellow = hair.secondary ?? hair.accent;
    const green: ToneRamp = { base: '#59d978', shadow: '#35ad52', light: '#99f5af' };
    const purple: ToneRamp = { base: '#a66bff', shadow: '#7b42d6', light: '#cfa8ff' };
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      if (dir === 'up') {
        drawCelEllipse(ctx, 0, -2.0, rx * 1.2, ry * 1.12, green, o, 1.0);
      }
      drawCelEllipse(ctx, -rx * 0.65, -ry * 0.65, 3.8, 3.4, hair.primary, o, 0.95);
      drawCelEllipse(ctx, -rx * 0.22, -ry * 0.95, 4.0, 3.6, yellow, o, 0.95);
      drawCelEllipse(ctx, rx * 0.26, -ry * 0.95, 4.0, 3.6, hair.accent, o, 0.95);
      drawCelEllipse(ctx, rx * 0.68, -ry * 0.64, 3.8, 3.4, purple, o, 0.95);
    });
  },
});

// 20. Upside-down broom bristles
registerHairRenderer('upside_down_broom', {
  drawFront(ctx, skeleton, hair, palette) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      // Flared straw bristle fan shooting upward
      ctx.beginPath();
      ctx.moveTo(-rx * 0.45, -ry * 0.78);
      ctx.lineTo(-rx * 0.88, -ry * 1.72);
      ctx.lineTo(-rx * 0.48, -ry * 1.56);
      ctx.lineTo(-rx * 0.22, -ry * 1.82);
      ctx.lineTo(0, -ry * 1.6);
      ctx.lineTo(rx * 0.24, -ry * 1.82);
      ctx.lineTo(rx * 0.5, -ry * 1.56);
      ctx.lineTo(rx * 0.88, -ry * 1.72);
      ctx.lineTo(rx * 0.45, -ry * 0.78);
      ctx.closePath();
      ctx.fillStyle = hair.primary.base;
      ctx.fill();

      // Straw bristle texture lines
      ctx.strokeStyle = hair.primary.shadow;
      ctx.lineWidth = 0.7;
      for (let i = -3; i <= 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * 1.1, -ry * 0.85);
        ctx.lineTo(i * 2.2, -ry * 1.62);
        ctx.stroke();
      }

      ctx.strokeStyle = o;
      ctx.lineWidth = OUTLINE_W;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Red twine binding band cinching the broom base
      drawCelRoundedRect(ctx, -rx * 0.52, -ry * 0.96, rx * 1.04, 2.2, 0.8, hair.accent, o, 0.9);
    });
  },
});
