// base/hairDetailsBatch4.ts — Batch 4 (Hairstyles 31–33)

import {
  type DetailedHairDef,
  drawBackHeadFill,
  drawHairCap,
  drawMiniRibbonBow,
  registerHairRenderer,
  withHeadTransform,
} from './hairDetails';
import {
  OUTLINE_W,
  drawCelCapsule,
  drawCelEllipse,
  eggPath,
} from './shapes';

// ============================================================================
// BATCH 4 CATALOG (HAIRSTYLES 31–33)
// ============================================================================

export const HAIR_BATCH_4: readonly DetailedHairDef[] = [
  {
    id: 131,
    name: 'Messy Alt Fringe',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'beanie',
    patternId: 'alt_fringe',
    primary: { base: '#211e29', shadow: '#110f17', light: '#3e394d' },
    accent: { base: '#b048ff', shadow: '#8124cc', light: '#d699ff' },
  },
  {
    id: 132,
    name: 'Coquette Ribbon Braids',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'beanie',
    patternId: 'coquette_braids',
    primary: { base: '#d9b589', shadow: '#b38c5f', light: '#f2d6b3' },
    accent: { base: '#ff9cb8', shadow: '#d6728f', light: '#ffcce0' },
  },
  {
    id: 133,
    name: 'Dyed Pattern Buzz Cut',
    rarity: 'epic',
    unlockLevel: 9,
    kind: 'cap',
    patternId: 'buzz_pattern',
    primary: { base: '#f0e2c4', shadow: '#cfbda0', light: '#fff6e3' },
    accent: { base: '#ff5c93', shadow: '#cc3568', light: '#ff99bc' },
    secondary: { base: '#2b2429', shadow: '#141013', light: '#4d414a' },
  },
];

// ============================================================================
// BATCH 4 RENDERERS (HAIRSTYLES 31–33)
// ============================================================================

// 31. Messy alt fringe covering one eye
registerHairRenderer('alt_fringe', {
  drawBack(ctx, skeleton, hair, palette, dir) {
    if (dir === 'up') {
      return;
    }
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      // Spiky choppy nape ends peeking behind the neck
      ctx.beginPath();
      ctx.moveTo(-rx * 0.9, 0);
      ctx.lineTo(-rx * 1.15, ry * 0.85);
      ctx.lineTo(-rx * 0.65, ry * 0.62);
      ctx.lineTo(0, ry * 0.92);
      ctx.lineTo(rx * 0.65, ry * 0.62);
      ctx.lineTo(rx * 1.15, ry * 0.85);
      ctx.lineTo(rx * 0.9, 0);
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
        return;
      }
      drawHairCap(ctx, rx, ry, hair.primary, o, 0.45);

      if (dir === 'side') {
        // Sweeping choppy fringe hanging over the eye in profile
        ctx.beginPath();
        ctx.moveTo(-rx * 0.4, -ry * 0.86);
        ctx.quadraticCurveTo(rx * 0.82, -ry * 0.72, rx * 0.92, ry * 0.35);
        ctx.lineTo(rx * 0.32, ry * 0.05);
        ctx.lineTo(rx * 0.25, ry * 0.42);
        ctx.lineTo(-rx * 0.25, -ry * 0.25);
        ctx.closePath();
        ctx.fillStyle = hair.primary.base;
        ctx.fill();
        ctx.strokeStyle = o;
        ctx.lineWidth = 0.95;
        ctx.lineJoin = 'round';
        ctx.stroke();

        // Vivid violet alt streak
        ctx.strokeStyle = hair.accent.base;
        ctx.lineWidth = 1.25;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(rx * 0.15, -ry * 0.62);
        ctx.quadraticCurveTo(rx * 0.58, -ry * 0.25, rx * 0.65, ry * 0.18);
        ctx.stroke();
      } else {
        // Dramatic diagonal alt fringe sweeping across and covering the left eye
        ctx.beginPath();
        ctx.moveTo(rx * 0.78, -ry * 0.68);
        ctx.quadraticCurveTo(rx * 0.12, -ry * 0.95, -rx * 0.95, -ry * 0.45);
        ctx.lineTo(-rx * 1.02, ry * 0.52);
        ctx.lineTo(-rx * 0.45, ry * 0.18);
        ctx.lineTo(-rx * 0.12, ry * 0.44);
        ctx.lineTo(rx * 0.08, -ry * 0.12);
        ctx.lineTo(rx * 0.48, -ry * 0.36);
        ctx.closePath();
        ctx.fillStyle = hair.primary.base;
        ctx.fill();
        ctx.strokeStyle = o;
        ctx.lineWidth = 0.95;
        ctx.lineJoin = 'round';
        ctx.stroke();

        // Dyed violet highlight streak along the fringe
        ctx.strokeStyle = hair.accent.base;
        ctx.lineWidth = 1.3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-rx * 0.15, -ry * 0.66);
        ctx.quadraticCurveTo(-rx * 0.56, -ry * 0.22, -rx * 0.65, ry * 0.15);
        ctx.stroke();

        // Opposite short choppy side lock
        drawCelCapsule(ctx, rx * 0.88, -ry * 0.35, rx * 0.94, ry * 0.32, 1.7, hair.primary, o, 0.9);
      }
    });
  },
});

// 32. Coquette braids woven with tiny bows
registerHairRenderer('coquette_braids', {
  drawBack(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      const drawBraid = (bx: number): void => {
        for (let i = 0; i < 4; i += 1) {
          const y = ry * 0.28 + i * 3.1;
          drawCelEllipse(ctx, bx, y, 2.05, 1.85, hair.primary, o, 0.85);
        }
        // Tiny woven pink bows along the braid
        drawMiniRibbonBow(ctx, bx, ry * 0.28 + 2.8, 0.65, hair.accent, o);
        drawMiniRibbonBow(ctx, bx, ry * 0.28 + 9.2, 0.72, hair.accent, o);
      };

      if (dir === 'side') {
        drawBraid(-rx * 0.65);
      } else {
        drawBraid(-rx * 0.86);
        drawBraid(rx * 0.86);
      }
    });
  },
  drawFront(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      if (dir === 'up') {
        drawBackHeadFill(ctx, rx, ry, hair.primary, o);
      } else {
        drawHairCap(ctx, rx, ry, hair.primary, o, 0.44);
        // Soft parted curtain wisps
        if (dir === 'down') {
          drawCelEllipse(ctx, -4.4, -ry * 0.46, 4.4, 2.3, hair.primary, o, 0.85, -0.2);
          drawCelEllipse(ctx, 4.4, -ry * 0.46, 4.4, 2.3, hair.primary, o, 0.85, 0.2);
        }
      }
      // Dainty crown bows anchoring the braids
      if (dir === 'side') {
        drawMiniRibbonBow(ctx, -rx * 0.56, -ry * 0.35, 0.85, hair.accent, o, -0.2);
      } else {
        drawMiniRibbonBow(ctx, -rx * 0.72, -ry * 0.4, 0.82, hair.accent, o, -0.25);
        drawMiniRibbonBow(ctx, rx * 0.72, -ry * 0.4, 0.82, hair.accent, o, 0.25);
      }
    });
  },
});

// 33. Buzz cut with dyed star or leopard patterns
registerHairRenderer('buzz_pattern', {
  drawFront(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    const spotRing = hair.secondary?.base ?? '#2b2429';
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      // Tight buzz-cut dome clipped cleanly to the head silhouette
      ctx.save();
      eggPath(ctx, 0, 0, rx * 1.02, ry * 1.02);
      ctx.clip();

      const cutoffY = dir === 'up' ? ry * 0.65 : -ry * 0.36;
      ctx.fillStyle = hair.primary.base;
      ctx.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 1.2 + cutoffY);

      // Subtle buzz-fade cel shadow on right
      ctx.fillStyle = hair.primary.shadow;
      ctx.fillRect(rx * 0.3, -ry * 1.2, rx, ry * 1.2 + cutoffY);

      // Dyed pink 5-point star + leopard rosette spots
      const drawDyedStar = (sx: number, sy: number, r: number): void => {
        ctx.beginPath();
        for (let i = 0; i < 10; i += 1) {
          const rad = i % 2 === 0 ? r : r * 0.45;
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          const px = sx + Math.cos(a) * rad;
          const py = sy + Math.sin(a) * rad;
          if (i === 0) {
            ctx.moveTo(px, py);
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.closePath();
        ctx.fillStyle = hair.accent.base;
        ctx.fill();
        ctx.strokeStyle = spotRing;
        ctx.lineWidth = 0.55;
        ctx.stroke();
      };

      const drawLeopardSpot = (lx: number, ly: number, r: number): void => {
        ctx.fillStyle = hair.accent.base;
        ctx.beginPath();
        ctx.arc(lx, ly, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = spotRing;
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.arc(lx, ly, r + 0.25, 0.2, Math.PI * 1.35);
        ctx.stroke();
      };

      drawDyedStar(-4.0, -ry * 0.68, 2.2);
      drawDyedStar(4.4, -ry * 0.62, 1.85);
      drawLeopardSpot(0.4, -ry * 0.82, 1.35);
      if (dir === 'up') {
        drawDyedStar(0.0, 0.5, 2.5);
        drawLeopardSpot(-5.2, -1.2, 1.4);
        drawLeopardSpot(5.0, 1.8, 1.35);
      }

      // Crisp buzz-cut hairline edge
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-rx * 1.1, cutoffY);
      ctx.lineTo(rx * 1.1, cutoffY);
      ctx.stroke();

      ctx.restore();

      // Re-stroke top egg outline cleanly
      ctx.save();
      eggPath(ctx, 0, 0, rx * 1.02, ry * 1.02);
      ctx.strokeStyle = o;
      ctx.lineWidth = OUTLINE_W;
      ctx.stroke();
      ctx.restore();
    });
  },
});
