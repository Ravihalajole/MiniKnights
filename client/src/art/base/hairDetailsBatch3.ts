// base/hairDetailsBatch3.ts — Batch 3 (Hairstyles 21–30)

import {
  type DetailedHairDef,
  drawBackHeadFill,
  drawHairCap,
  registerHairRenderer,
  withHeadTransform,
} from './hairDetails';
import {
  OUTLINE_W,
  drawCelCapsule,
  drawCelEllipse,
  drawCelRoundedRect,
  eggPath,
} from './shapes';

// ============================================================================
// BATCH 3 CATALOG (HAIRSTYLES 21–30)
// ============================================================================

// BATCH 3 RENDERERS (HAIRSTYLES 21–30)
// ============================================================================

// 21. Melting ice cream scoop hair
registerHairRenderer('ice_cream_scoop', {
  drawFront(ctx, skeleton, hair, palette) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      // Rounded scoop dome sitting on top of head
      drawCelEllipse(ctx, 0, -ry * 0.78, rx * 0.96, ry * 0.62, hair.primary, o, 1.0);

      // Melting wavy cream drips hugging the forehead/sides
      ctx.beginPath();
      ctx.moveTo(-rx * 0.96, -ry * 0.62);
      ctx.quadraticCurveTo(-rx * 0.85, -ry * 0.1, -rx * 0.64, -ry * 0.12);
      ctx.quadraticCurveTo(-rx * 0.48, -ry * 0.52, -rx * 0.25, -ry * 0.42);
      ctx.quadraticCurveTo(-rx * 0.05, 0.05, rx * 0.16, -ry * 0.42);
      ctx.quadraticCurveTo(rx * 0.44, -ry * 0.58, rx * 0.62, -ry * 0.18);
      ctx.quadraticCurveTo(rx * 0.85, -ry * 0.16, rx * 0.96, -ry * 0.62);
      ctx.closePath();
      ctx.fillStyle = hair.primary.base;
      ctx.fill();
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.95;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Colorful rainbow sprinkles
      const sprinkles: readonly [number, number, number, string][] = [
        [-4.2, -ry * 0.92, 0.4, '#62d9ff'],
        [2.6, -ry * 1.02, -0.5, '#ffe052'],
        [-1.0, -ry * 0.78, 0.2, '#73e68c'],
        [4.8, -ry * 0.76, -0.3, '#ffffff'],
      ];
      ctx.lineWidth = 1.1;
      ctx.lineCap = 'round';
      for (let i = 0; i < sprinkles.length; i += 1) {
        const [sx, sy, rot, col] = sprinkles[i]!;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rot);
        ctx.strokeStyle = col;
        ctx.beginPath();
        ctx.moveTo(-1.0, 0);
        ctx.lineTo(1.0, 0);
        ctx.stroke();
        ctx.restore();
      }

      // Glossy maraschino cherry perched on top
      drawCelEllipse(ctx, 0.6, -ry * 1.38, 2.3, 2.2, hair.accent, o, 0.85);
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(0.8, -ry * 1.56);
      ctx.quadraticCurveTo(1.8, -ry * 1.85, 3.2, -ry * 1.75);
      ctx.stroke();
    });
  },
});

// 22. Static-shock electrocuted spikes
registerHairRenderer('static_shock', {
  drawBack(ctx, skeleton, hair, palette) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      // Wild jagged starburst of electrocuted spikes radiating in all directions
      ctx.beginPath();
      const spikes = 12;
      for (let i = 0; i < spikes * 2; i += 1) {
        const a = (i * Math.PI) / spikes - Math.PI / 2;
        const isTip = i % 2 === 0;
        const rX = isTip ? rx * 1.42 : rx * 0.92;
        const rY = isTip ? ry * 1.48 : ry * 0.92;
        const px = Math.cos(a) * rX;
        const py = Math.sin(a) * rY - 1.2;
        if (i === 0) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.closePath();
      ctx.fillStyle = hair.primary.base;
      ctx.fill();
      ctx.strokeStyle = o;
      ctx.lineWidth = OUTLINE_W;
      ctx.lineJoin = 'round';
      ctx.stroke();
    });
  },
  drawFront(ctx, skeleton, hair, palette) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      // Crackling cyan electric arcs dancing around the spiky crown
      const flip = skeleton.frame % 2 === 0 ? 1 : -1;
      ctx.strokeStyle = hair.accent.base;
      ctx.lineWidth = 1.05;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-rx * 0.75, -ry * 1.12);
      ctx.lineTo(-rx * 0.45, -ry * 1.38 * (flip > 0 ? 1 : 0.95));
      ctx.lineTo(-rx * 0.25, -ry * 1.14);
      ctx.moveTo(rx * 0.35, -ry * 1.22);
      ctx.lineTo(rx * 0.65, -ry * 1.45);
      ctx.lineTo(rx * 0.82, -ry * 1.15);
      ctx.stroke();

      // Tiny jagged bangs sticking straight up
      ctx.fillStyle = hair.primary.light;
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-5.0, -ry * 0.68);
      ctx.lineTo(-2.5, -ry * 1.15);
      ctx.lineTo(0, -ry * 0.76);
      ctx.lineTo(2.8, -ry * 1.18);
      ctx.lineTo(5.2, -ry * 0.68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  },
});

// 23. Fluffy "broccoli" taper cut
registerHairRenderer('broccoli_taper', {
  drawFront(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      if (dir === 'up') {
        // Tapered fade back with puffy curly crown on top
        drawCelRoundedRect(ctx, -rx * 0.82, -ry * 0.3, rx * 1.64, ry * 0.9, 2.0, hair.primary, o, 0.9);
      }
      // Dense fluffy curly broccoli-top cluster overhanging the forehead
      const puffs: readonly [number, number, number][] =
        dir === 'side'
          ? [
              [-3.8, -ry * 0.86, 3.6],
              [0.6, -ry * 1.04, 4.0],
              [5.0, -ry * 0.86, 3.6],
              [2.6, -ry * 0.66, 3.2],
            ]
          : [
              [-6.2, -ry * 0.78, 3.4],
              [-2.4, -ry * 1.02, 3.9],
              [2.2, -ry * 1.02, 3.9],
              [6.2, -ry * 0.78, 3.4],
              [0, -ry * 0.74, 3.4],
            ];
      for (let i = 0; i < puffs.length; i += 1) {
        const [px, py, r] = puffs[i]!;
        drawCelEllipse(ctx, px, py, r, r * 0.85, hair.primary, o, 0.95);
      }
    });
  },
});

// 24. Two-tone split dye (half black, half neon)
registerHairRenderer('split_dye', {
  drawFront(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      if (dir === 'up') {
        // Clean vertical split down the center of the back of the head
        ctx.save();
        eggPath(ctx, 0, 0, rx * 1.03, ry * 1.02);
        ctx.clip();
        ctx.fillStyle = hair.primary.base;
        ctx.fillRect(-rx * 1.2, -ry * 1.2, rx * 1.2, ry * 2.4);
        ctx.fillStyle = hair.accent.base;
        ctx.fillRect(0, -ry * 1.2, rx * 1.2, ry * 2.4);
        ctx.restore();
        eggPath(ctx, 0, 0, rx * 1.03, ry * 1.02);
        ctx.strokeStyle = o;
        ctx.lineWidth = OUTLINE_W;
        ctx.stroke();
        return;
      }

      if (dir === 'side') {
        // Side view shows the neon-green half cleanly
        drawHairCap(ctx, rx, ry, hair.accent, o, 0.46);
        drawCelCapsule(ctx, -rx * 0.65, -ry * 0.3, -rx * 0.68, ry * 0.68, 3.2, hair.accent, o, 0.95);
        return;
      }

      // Front view: left half jet black, right half electric neon green
      ctx.save();
      ctx.beginPath();
      ctx.rect(-rx * 1.3, -ry * 1.3, rx * 1.3, ry * 2.6);
      ctx.clip();
      drawHairCap(ctx, rx, ry, hair.primary, o, 0.46);
      drawCelCapsule(ctx, -rx * 0.92, -ry * 0.32, -rx * 0.94, ry * 0.68, 2.1, hair.primary, o, 0.95);
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, -ry * 1.3, rx * 1.3, ry * 2.6);
      ctx.clip();
      drawHairCap(ctx, rx, ry, hair.accent, o, 0.46);
      drawCelCapsule(ctx, rx * 0.92, -ry * 0.32, rx * 0.94, ry * 0.68, 2.1, hair.accent, o, 0.95);
      ctx.restore();

      // Crisp center part line
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(0, -ry * 1.02);
      ctx.lineTo(0, -ry * 0.42);
      ctx.stroke();
    });
  },
});

// 25. Y2K spiky liberty spikes
registerHairRenderer('liberty_spikes', {
  drawFront(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      if (dir === 'up') {
        drawBackHeadFill(ctx, rx, ry, hair.accent, o);
      } else {
        drawHairCap(ctx, rx, ry, hair.accent, o, 0.38);
      }

      // 5 dramatic punk liberty spikes fanning out like a crown
      const spikeAngles = dir === 'side' ? [-0.75, -0.25, 0.25, 0.7] : [-1.05, -0.52, 0, 0.52, 1.05];
      for (let i = 0; i < spikeAngles.length; i += 1) {
        const ang = spikeAngles[i]!;
        ctx.save();
        ctx.translate(0, -ry * 0.3);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(-2.3, -ry * 0.52);
        ctx.lineTo(0, -ry * 1.55);
        ctx.lineTo(2.3, -ry * 0.52);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? hair.primary.base : hair.accent.base;
        ctx.fill();
        ctx.strokeStyle = o;
        ctx.lineWidth = 0.95;
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.restore();
      }
    });
  },
});

// 26. Long dramatic "dragon braids"
registerHairRenderer('dragon_braids', {
  drawBack(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    const band = hair.accent;
    const tassel = hair.secondary ?? hair.accent;

    withHeadTransform(ctx, skeleton, (rx, ry) => {
      const drawBraid = (bx: number): void => {
        // Segmented chunky dragon-braid links cascading past the shoulders
        for (let i = 0; i < 4; i += 1) {
          const y = ry * 0.35 + i * 3.4;
          const r = 2.4 - i * 0.22;
          drawCelEllipse(ctx, bx, y, r, 2.0, hair.primary, o, 0.9);
        }
        // Gold cuff + crimson tassel at tip
        drawCelRoundedRect(ctx, bx - 1.6, ry * 0.35 + 12.2, 3.2, 1.6, 0.6, band, o, 0.75);
        drawCelEllipse(ctx, bx, ry * 0.35 + 15.2, 1.8, 2.2, tassel, o, 0.8);
      };

      if (dir === 'side') {
        drawBraid(-rx * 0.72);
      } else {
        drawBraid(-rx * 0.84);
        drawBraid(rx * 0.84);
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
      }
      // Gold hair-ring cuffs at the top of the braids
      if (dir === 'side') {
        drawCelRoundedRect(ctx, -rx * 0.85, -ry * 0.3, 3.4, 1.8, 0.7, hair.accent, o, 0.8);
      } else {
        drawCelRoundedRect(ctx, -rx * 0.96, -ry * 0.2, 3.2, 1.8, 0.7, hair.accent, o, 0.8);
        drawCelRoundedRect(ctx, rx * 0.96 - 3.2, -ry * 0.2, 3.2, 1.8, 0.7, hair.accent, o, 0.8);
      }
    });
  },
});

// 27. Curtain bangs / middle part
registerHairRenderer('curtain_bangs', {
  drawFront(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      if (dir === 'up') {
        drawBackHeadFill(ctx, rx, ry, hair.primary, o);
        return;
      }
      drawHairCap(ctx, rx, ry, hair.primary, o, 0.42);
      if (dir === 'down') {
        // Sweeping symmetric S-curve curtain bangs parted down the middle
        for (let side = -1; side <= 1; side += 2) {
          ctx.beginPath();
          ctx.moveTo(0, -ry * 0.92);
          ctx.bezierCurveTo(side * 4.2, -ry * 0.95, side * rx * 1.05, -ry * 0.4, side * rx * 0.94, ry * 0.25);
          ctx.quadraticCurveTo(side * rx * 0.62, -ry * 0.15, side * 1.6, -ry * 0.48);
          ctx.quadraticCurveTo(side * 0.4, -ry * 0.68, 0, -ry * 0.92);
          ctx.closePath();
          ctx.fillStyle = hair.primary.base;
          ctx.fill();
          ctx.strokeStyle = o;
          ctx.lineWidth = 0.95;
          ctx.lineJoin = 'round';
          ctx.stroke();
        }
      } else {
        // Side sweep swooping across temple
        ctx.beginPath();
        ctx.moveTo(0, -ry * 0.92);
        ctx.bezierCurveTo(5.6, -ry * 0.85, rx * 0.95, -ry * 0.3, rx * 0.65, ry * 0.2);
        ctx.quadraticCurveTo(2.4, -ry * 0.2, 0, -ry * 0.52);
        ctx.closePath();
        ctx.fillStyle = hair.primary.base;
        ctx.fill();
        ctx.strokeStyle = o;
        ctx.lineWidth = 0.95;
        ctx.stroke();
      }
    });
  },
});

// 28. Oversized anime protagonist spikes
registerHairRenderer('anime_spikes', {
  drawBack(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      // Swept-back giant protagonist silhouette spikes
      ctx.beginPath();
      if (dir === 'side') {
        ctx.moveTo(-rx * 0.5, -ry * 0.8);
        ctx.lineTo(-rx * 1.55, -ry * 1.22);
        ctx.lineTo(-rx * 1.0, -ry * 0.45);
        ctx.lineTo(-rx * 1.62, -ry * 0.25);
        ctx.lineTo(-rx * 0.95, ry * 0.22);
        ctx.lineTo(-rx * 1.32, ry * 0.65);
        ctx.lineTo(-rx * 0.5, ry * 0.45);
      } else {
        ctx.moveTo(-rx * 0.8, -ry * 0.6);
        ctx.lineTo(-rx * 1.52, -ry * 1.1);
        ctx.lineTo(-rx * 0.92, -ry * 0.3);
        ctx.lineTo(-rx * 1.45, ry * 0.15);
        ctx.lineTo(-rx * 0.8, ry * 0.35);
        ctx.lineTo(rx * 0.8, ry * 0.35);
        ctx.lineTo(rx * 1.45, ry * 0.15);
        ctx.lineTo(rx * 0.92, -ry * 0.3);
        ctx.lineTo(rx * 1.52, -ry * 1.1);
        ctx.lineTo(rx * 0.8, -ry * 0.6);
      }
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
      // Dramatic sharp protagonist bangs over the forehead
      ctx.beginPath();
      ctx.moveTo(-rx * 0.88, -ry * 0.56);
      ctx.lineTo(-rx * 0.48, -ry * 0.08);
      ctx.lineTo(-rx * 0.2, -ry * 0.46);
      ctx.lineTo(0.4, -ry * 0.02);
      ctx.lineTo(rx * 0.28, -ry * 0.46);
      ctx.lineTo(rx * 0.64, -ry * 0.1);
      ctx.lineTo(rx * 0.88, -ry * 0.56);
      ctx.closePath();
      ctx.fillStyle = hair.primary.base;
      ctx.fill();
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.95;
      ctx.lineJoin = 'round';
      ctx.stroke();
    });
  },
});

// 29. Sleek slicked-back "clean" bun
registerHairRenderer('sleek_clean_bun', {
  drawBack(ctx, skeleton, hair, palette, dir) {
    if (dir === 'down') {
      return;
    }
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      if (dir === 'side') {
        // Low sleek chignon bun tucked neatly at the nape
        drawCelEllipse(ctx, -rx * 0.98, 0.6, 3.2, 3.0, hair.primary, o, 0.95);
        drawCelRoundedRect(ctx, -rx * 0.85, -1.2, 1.4, 3.6, 0.6, hair.accent, o, 0.7);
      }
    });
  },
  drawFront(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      if (dir === 'up') {
        drawBackHeadFill(ctx, rx, ry, hair.primary, o);
        // Neat low bun centered on back of head with minimalist claw clip
        drawCelEllipse(ctx, 0, 1.8, 3.8, 3.3, hair.primary, o, 1.0);
        drawCelRoundedRect(ctx, -2.6, 0.6, 5.2, 1.8, 0.8, hair.accent, o, 0.8);
        return;
      }
      // Ultra-smooth slicked-back hairline with glossy shine arc
      drawHairCap(ctx, rx, ry, hair.primary, o, 0.36);
      ctx.strokeStyle = hair.primary.light;
      ctx.lineWidth = 1.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, -ry * 0.3, rx * 0.68, Math.PI * 1.18, Math.PI * 1.58);
      ctx.stroke();
    });
  },
});

// 30. Jellyfish haircut (round mushroom bob top + long wispy under-tentacles)
registerHairRenderer('jellyfish_cut', {
  drawBack(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      // Long straight under-layer "tentacles" hanging past the shoulders
      const count = dir === 'side' ? 3 : 5;
      const span = dir === 'side' ? rx * 0.9 : rx * 1.6;
      const startX = dir === 'side' ? -rx * 0.85 : -rx * 0.8;
      for (let i = 0; i < count; i += 1) {
        const tx = startX + (i / (count - 1)) * span;
        drawCelCapsule(ctx, tx, ry * 0.2, tx, ry * 1.62, 1.55, hair.accent, o, 0.85);
      }
    });
  },
  drawFront(ctx, skeleton, hair, palette, dir) {
    const o = palette.outline;
    withHeadTransform(ctx, skeleton, (rx, ry) => {
      if (dir === 'up') {
        // Distinct round jellyfish bell-cap sitting over the long under-layer
        drawCelEllipse(ctx, 0, -ry * 0.15, rx * 1.08, ry * 0.88, hair.primary, o, 1.05);
        return;
      }
      // Round dome bob top with crisp straight edge
      drawHairCap(ctx, rx, ry, hair.primary, o, 0.46);
      if (dir === 'down') {
        drawCelRoundedRect(ctx, -rx * 0.86, -ry * 0.72, rx * 1.72, 4.2, 1.2, hair.primary, o, 0.95);
        drawCelEllipse(ctx, -rx * 0.94, 0.4, 2.3, 4.4, hair.primary, o, 0.95);
        drawCelEllipse(ctx, rx * 0.94, 0.4, 2.3, 4.4, hair.primary, o, 0.95);
      } else {
        drawCelEllipse(ctx, -rx * 0.62, 0.2, 3.8, 4.8, hair.primary, o, 0.95);
      }
    });
  },
});
