// base/accessoryDetailsBatch2.ts — Batch 2 (Accessories 11–20)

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
} from './shapes';

// ============================================================================
// BATCH 2 CATALOG (ACCESSORIES 11–20)
// ============================================================================

// BATCH 2 RENDERERS (ACCESSORIES 11–20)
// ============================================================================

// 11. Tiny glowing angel halo
registerAccessoryRenderer('angel_halo', {
  drawFront(ctx, skeleton, acc, palette) {
    const o = palette.outline;
    const hover = skeleton.frame % 2 === 0 ? 0 : -0.6;
    withAccHeadTransform(ctx, skeleton, (_rx, ry) => {
      const y = -ry - 3.6 + hover;
      // Soft outer golden glow
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = acc.primary.light;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.ellipse(0, y, 6.4, 2.0, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Crisp cel-outlined golden ring
      ctx.strokeStyle = o;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, y, 6.4, 2.0, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = acc.primary.base;
      ctx.lineWidth = 1.45;
      ctx.stroke();

      // Specular gleam highlight on left arc
      ctx.strokeStyle = acc.accent.base;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.ellipse(0, y, 6.4, 2.0, 0, Math.PI * 1.1, Math.PI * 1.55);
      ctx.stroke();
    });
  },
});

// 12. Orange traffic cone hat
registerAccessoryRenderer('traffic_cone_hat', {
  drawFront(ctx, skeleton, acc, palette) {
    const o = palette.outline;
    withAccHeadTransform(ctx, skeleton, (rx, ry) => {
      // Slightly tilted jauntily on top of head
      ctx.save();
      ctx.translate(0.6, -ry + 1.0);
      ctx.rotate(0.08);
      // Square-rounded cone base
      drawCelRoundedRect(ctx, -rx * 0.72, -1.6, rx * 1.44, 2.4, 0.8, acc.primary, o, 0.95);
      // Cone body
      ctx.beginPath();
      ctx.moveTo(-rx * 0.56, -1.4);
      ctx.lineTo(-1.3, -10.8);
      ctx.quadraticCurveTo(0, -11.6, 1.3, -10.8);
      ctx.lineTo(rx * 0.56, -1.4);
      ctx.closePath();
      ctx.fillStyle = acc.primary.base;
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = acc.accent.base;
      ctx.fillRect(-rx, -8.2, rx * 2, 1.8);
      ctx.fillRect(-rx, -4.6, rx * 2, 1.8);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
      ctx.fillRect(1.6, -12, rx, 12);
      ctx.restore();
      ctx.strokeStyle = o;
      ctx.lineWidth = OUTLINE_W;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    });
  },
});

// 13. Slice of toast held in the mouth
registerAccessoryRenderer('mouth_toast', {
  drawFront(ctx, skeleton, acc, palette, dir) {
    if (dir === 'up') {
      return;
    }
    const o = palette.outline;
    const butter = acc.secondary ?? acc.primary;
    withAccHeadTransform(ctx, skeleton, () => {
      const tx = dir === 'side' ? 7.6 : 1.6;
      const ty = 4.2;
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(dir === 'side' ? 0.18 : 0.14);

      // Crust outline shape (bread slice with puffy top)
      ctx.beginPath();
      ctx.moveTo(-3.2, -1.2);
      ctx.bezierCurveTo(-4.0, -3.2, -1.2, -3.6, 0, -2.8);
      ctx.bezierCurveTo(1.2, -3.6, 4.0, -3.2, 3.2, -1.2);
      ctx.lineTo(3.0, 2.8);
      ctx.quadraticCurveTo(0, 3.4, -3.0, 2.8);
      ctx.closePath();
      ctx.fillStyle = acc.accent.base;
      ctx.fill();
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.9;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Inner pale toasted crumb
      ctx.beginPath();
      ctx.moveTo(-2.3, -1.0);
      ctx.bezierCurveTo(-2.8, -2.2, -0.8, -2.5, 0, -2.0);
      ctx.bezierCurveTo(0.8, -2.5, 2.8, -2.2, 2.3, -1.0);
      ctx.lineTo(2.1, 2.0);
      ctx.lineTo(-2.1, 2.0);
      ctx.closePath();
      ctx.fillStyle = acc.primary.base;
      ctx.fill();

      // Melting pat of yellow butter in the middle
      drawCelRoundedRect(ctx, -1.2, -0.8, 2.4, 2.1, 0.5, butter, o, 0.55);
      ctx.restore();
    });
  },
});

// 14. Toilet plunger stuck to the forehead
registerAccessoryRenderer('forehead_plunger', {
  drawFront(ctx, skeleton, acc, palette, dir) {
    if (dir === 'up') {
      return;
    }
    const o = palette.outline;
    withAccHeadTransform(ctx, skeleton, (rx, ry) => {
      ctx.save();
      if (dir === 'side') {
        // Sticking straight forward out of the forehead
        ctx.translate(rx * 0.72, -ry * 0.42);
        ctx.rotate(-0.18);
        // Wooden handle
        drawCelCapsule(ctx, 2.4, 0, 11.0, 0, 1.0, acc.accent, o, 0.85);
        // Red rubber suction cup
        ctx.beginPath();
        ctx.moveTo(0, -3.4);
        ctx.quadraticCurveTo(3.4, -2.4, 3.4, 0);
        ctx.quadraticCurveTo(3.4, 2.4, 0, 3.4);
        ctx.closePath();
        ctx.fillStyle = acc.primary.base;
        ctx.fill();
        ctx.strokeStyle = o;
        ctx.lineWidth = 0.95;
        ctx.lineJoin = 'round';
        ctx.stroke();
      } else {
        // Stuck right onto the upper forehead, handle poking up-forward
        ctx.translate(0, -ry * 0.56);
        drawCelEllipse(ctx, 0, 0, 3.6, 2.4, acc.primary, o, 0.95);
        drawCelCapsule(ctx, 0, -0.6, 0.8, -8.2, 1.0, acc.accent, o, 0.85);
      }
      ctx.restore();
    });
  },
});

// 15. Propeller beanie
registerAccessoryRenderer('propeller_beanie', {
  drawFront(ctx, skeleton, acc, palette) {
    const o = palette.outline;
    const yellow = acc.secondary ?? acc.accent;
    const spin = skeleton.frame % 2 === 0 ? 1 : 0.45;
    withAccHeadTransform(ctx, skeleton, (rx, ry) => {
      // Multi-panel striped beanie dome
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, -ry * 0.54, rx * 0.96, ry * 0.52, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = acc.primary.base;
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = acc.accent.base;
      ctx.fillRect(-rx * 0.35, -ry * 1.2, rx * 0.7, ry * 0.8);
      ctx.fillStyle = yellow.base;
      ctx.fillRect(rx * 0.35, -ry * 1.2, rx * 0.7, ry * 0.8);
      ctx.restore();
      ctx.strokeStyle = o;
      ctx.lineWidth = OUTLINE_W;
      ctx.stroke();
      ctx.restore();

      // Small visor rim
      drawCelRoundedRect(ctx, -rx * 0.94, -ry * 0.56, rx * 1.88, 1.9, 0.8, acc.accent, o, 0.85);

      // Propeller pin & spinning blades on top
      const py = -ry * 1.18;
      drawCelCapsule(ctx, 0, -ry * 1.0, 0, py, 0.65, palette.metal, o, 0.75);
      drawCelEllipse(ctx, -3.4 * spin, py, 3.2 * spin, 1.0, yellow, o, 0.75);
      drawCelEllipse(ctx, 3.4 * spin, py, 3.2 * spin, 1.0, yellow, o, 0.75);
      drawCelEllipse(ctx, 0, py, 1.1, 1.1, acc.accent, o, 0.7);
    });
  },
});

// 16. Yellow "Wet Floor" sign worn as a hat
registerAccessoryRenderer('wet_floor_hat', {
  drawFront(ctx, skeleton, acc, palette) {
    const o = palette.outline;
    withAccHeadTransform(ctx, skeleton, (rx, ry) => {
      ctx.save();
      ctx.translate(0, -ry + 0.6);
      // A-frame yellow caution sign trapezoid
      ctx.beginPath();
      ctx.moveTo(-rx * 0.68, 0.4);
      ctx.lineTo(-rx * 0.44, -9.2);
      ctx.lineTo(rx * 0.44, -9.2);
      ctx.lineTo(rx * 0.68, 0.4);
      ctx.closePath();
      ctx.fillStyle = acc.primary.base;
      ctx.fill();
      ctx.strokeStyle = o;
      ctx.lineWidth = OUTLINE_W;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Cutout carry handle slot near top
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.65;
      ctx.fillRect(-2.0, -8.2, 4.0, 1.1);
      ctx.strokeRect(-2.0, -8.2, 4.0, 1.1);

      // Black caution triangle + tiny slipping stick figure
      ctx.strokeStyle = acc.accent.base;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(0, -6.2);
      ctx.lineTo(3.4, -1.2);
      ctx.lineTo(-3.4, -1.2);
      ctx.closePath();
      ctx.stroke();

      // Exclamation / slip dot inside triangle
      ctx.fillStyle = acc.accent.base;
      ctx.beginPath();
      ctx.arc(0, -4.1, 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-0.8, -2.0);
      ctx.lineTo(0.4, -3.2);
      ctx.lineTo(1.4, -2.1);
      ctx.stroke();
      ctx.restore();
    });
  },
});

// 17. Giant rubber ducky floatie around the waist
registerAccessoryRenderer('ducky_floatie', {
  drawBack(ctx, skeleton, acc, palette) {
    const o = palette.outline;
    withAccTorsoTransform(ctx, skeleton, (cx, _topY, botY, bellyRx) => {
      // Back rim of inflatable tube behind torso
      drawCelEllipse(ctx, cx, botY - 2.6, bellyRx + 4.4, 3.2, acc.primary, o, 0.95);
    });
  },
  drawFront(ctx, skeleton, acc, palette, dir) {
    const o = palette.outline;
    withAccTorsoTransform(ctx, skeleton, (cx, _topY, botY, bellyRx) => {
      const y = botY - 1.6;
      // Plump front inflatable ducky ring wrapping the waist
      drawCelRoundedRect(
        ctx,
        cx - bellyRx - 4.4,
        y - 2.4,
        (bellyRx + 4.4) * 2,
        5.0,
        2.4,
        acc.primary,
        o,
        OUTLINE_W
      );

      // Cute ducky head perched on the front/side of the floatie
      const dx = dir === 'side' ? cx + bellyRx + 2.6 : cx - bellyRx - 2.0;
      const dy = y - 3.6;
      drawCelEllipse(ctx, dx, dy, 2.7, 2.5, acc.primary, o, 0.95);
      drawCelEllipse(
        ctx,
        dir === 'side' ? dx + 2.4 : dx - 2.2,
        dy + 0.5,
        1.35,
        0.8,
        acc.accent,
        o,
        0.75
      );
      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.arc(dir === 'side' ? dx + 1.0 : dx - 0.8, dy - 0.4, 0.5, 0, Math.PI * 2);
      ctx.fill();
    });
  },
});

// 18. Taped-together cardboard crown
registerAccessoryRenderer('cardboard_crown', {
  drawFront(ctx, skeleton, acc, palette) {
    const o = palette.outline;
    const gem = acc.secondary ?? acc.accent;
    withAccHeadTransform(ctx, skeleton, (_rx, ry) => {
      ctx.save();
      ctx.translate(0, -ry + 1.6);
      ctx.rotate(-0.06);
      // Slightly crooked hand-cut cardboard zig-zag crown
      ctx.beginPath();
      ctx.moveTo(-6.8, 0.2);
      ctx.lineTo(-7.6, -5.8);
      ctx.lineTo(-3.2, -2.6);
      ctx.lineTo(0.2, -6.8);
      ctx.lineTo(3.4, -2.8);
      ctx.lineTo(7.4, -5.5);
      ctx.lineTo(6.8, 0.2);
      ctx.closePath();
      ctx.fillStyle = acc.primary.base;
      ctx.fill();
      ctx.strokeStyle = o;
      ctx.lineWidth = OUTLINE_W;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Masking tape strips holding the cardboard together
      drawCelRoundedRect(ctx, -4.6, -2.8, 3.2, 1.6, 0.3, acc.accent, o, 0.6);
      drawCelRoundedRect(ctx, 2.0, -2.6, 3.0, 1.5, 0.3, acc.accent, o, 0.6);
      // Glued-on plastic red craft gem in center
      drawCelEllipse(ctx, 0.1, -2.0, 1.35, 1.35, gem, o, 0.7);
      ctx.restore();
    });
  },
});

// 19. Glass fishbowl helmet (with a goldfish inside)
registerAccessoryRenderer('fishbowl_helmet', {
  drawFront(ctx, skeleton, acc, palette, dir) {
    const o = palette.outline;
    const plant = acc.secondary?.base ?? '#6bc45e';
    const swim = skeleton.frame % 2 === 0 ? 0 : 0.7;

    withAccHeadTransform(ctx, skeleton, (rx, ry) => {
      // Translucent spherical glass bowl enclosing the head
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, -0.4, rx * 1.18, 0, Math.PI * 2);
      ctx.fillStyle = acc.primary.base;
      ctx.globalAlpha = 0.28;
      ctx.fill();
      ctx.globalAlpha = 1;

      // Waterline + tiny seaweed + swimming goldfish clipped inside the bowl
      ctx.save();
      ctx.clip();
      ctx.fillStyle = acc.primary.shadow;
      ctx.globalAlpha = 0.22;
      ctx.fillRect(-rx * 1.3, -ry * 0.45, rx * 2.6, ry * 1.9);
      ctx.globalAlpha = 1;

      // Tiny green aquatic kelp leaf on left rim
      ctx.fillStyle = plant;
      ctx.beginPath();
      ctx.ellipse(-rx * 0.86, ry * 0.5, 1.2, 2.8, -0.25, 0, Math.PI * 2);
      ctx.fill();

      // Little orange goldfish swimming near the upper-right glass
      const fx = (dir === 'side' ? 4.8 : 6.4) - swim;
      const fy = -ry * 0.56 + swim * 0.4;
      ctx.fillStyle = acc.accent.base;
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 2.0, 1.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Goldfish tail fin
      ctx.beginPath();
      ctx.moveTo(fx + 1.8, fy);
      ctx.lineTo(fx + 3.2, fy - 1.1);
      ctx.lineTo(fx + 3.2, fy + 1.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Crisp glass bowl outline + curved specular highlight
      ctx.strokeStyle = o;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.arc(0, -0.4, rx * 1.18, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, -0.4, rx * 1.02, Math.PI * 1.14, Math.PI * 1.42);
      ctx.stroke();

      // Rim neck collar at bottom of fishbowl
      drawCelRoundedRect(ctx, -6.2, ry * 0.88, 12.4, 2.2, 0.9, palette.metal, o, 0.85);
      ctx.restore();
    });
  },
});

// 20. Giant novelty handlebar mustache
registerAccessoryRenderer('handlebar_mustache', {
  drawFront(ctx, skeleton, acc, palette, dir) {
    if (dir === 'up') {
      return;
    }
    const o = palette.outline;
    withAccHeadTransform(ctx, skeleton, () => {
      const mx = dir === 'side' ? 5.6 : 0;
      const my = 3.2;
      ctx.save();
      ctx.translate(mx, my);

      const drawHalf = (side: number): void => {
        ctx.beginPath();
        ctx.moveTo(0, -0.8);
        ctx.bezierCurveTo(side * 3.0, -2.2, side * 5.8, -0.6, side * 7.8, -1.8);
        ctx.bezierCurveTo(side * 9.2, -2.6, side * 8.6, -4.2, side * 7.0, -3.4);
        ctx.bezierCurveTo(side * 8.8, -3.0, side * 8.4, 0.6, side * 5.4, 1.4);
        ctx.bezierCurveTo(side * 3.2, 2.0, side * 1.2, 1.2, 0, 0.6);
        ctx.closePath();
        ctx.fillStyle = acc.primary.base;
        ctx.fill();
        ctx.strokeStyle = o;
        ctx.lineWidth = 0.9;
        ctx.lineJoin = 'round';
        ctx.stroke();
      };

      if (dir === 'side') {
        drawHalf(1);
      } else {
        drawHalf(-1);
        drawHalf(1);
      }
      ctx.restore();
    });
  },
});
