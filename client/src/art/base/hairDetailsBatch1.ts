// Detailed hair patterns, batch 1.
import {
  type DetailedHairDef,
  registerHairRenderer,
  withHeadTransform,
  drawHairCap,
  drawMiniRibbonBow,
  drawHairFlower,
  drawBackHeadFill,
} from './hairDetails';
import {
  OUTLINE_W,
  barrelPath,
  drawCelBarrel,
  drawCelCapsule,
  drawCelEgg,
  drawCelEllipse,
  drawCelRoundedRect,
  eggPath,
  roundedRectPath,
} from './shapes';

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
