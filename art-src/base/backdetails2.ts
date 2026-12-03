// base/backDetailsBatch2.ts — Batch 2 (Backpacks 11–20)

import {
  type DetailedBackDef,
  registerBackRenderer,
  withBackTransform,
} from './backDetails';
import {
  OUTLINE_W,
  drawCelCapsule,
  drawCelEllipse,
  drawCelRoundedRect,
} from './shapes';

// ============================================================================
// BATCH 2 CATALOG (BACKPACKS 11–20)
// ============================================================================

export const BACKS_BATCH_2: readonly DetailedBackDef[] = [
  {
    id: 111,
    name: 'Mini Frog-Face Pouch',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'backpack',
    patternId: 'frog_pouch',
    primary: { base: '#79c968', shadow: '#54a345', light: '#a3e693' },
    accent: { base: '#f59eb0', shadow: '#d47488', light: '#ffc7d2' },
    secondary: { base: '#ffffff', shadow: '#dce3db', light: '#ffffff' },
  },
  {
    id: 112,
    name: 'Kitchen Toaster',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'backpack',
    patternId: 'kitchen_toaster',
    primary: { base: '#c9d4de', shadow: '#96a5b3', light: '#edf4fa' },
    accent: { base: '#e0b070', shadow: '#b58445', light: '#f7d29c' },
    secondary: { base: '#383d47', shadow: '#1f2229', light: '#5c6373' },
  },
  {
    id: 113,
    name: 'Oversized AA Battery',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'backpack',
    patternId: 'aa_battery',
    primary: { base: '#2b2d36', shadow: '#17181f', light: '#4a4e5e' },
    accent: { base: '#d99b43', shadow: '#ad7424', light: '#f5be6e' },
    secondary: { base: '#c9d1db', shadow: '#949eab', light: '#eef2f7' },
  },
  {
    id: 114,
    name: 'Cardboard Jetpack',
    rarity: 'common',
    unlockLevel: 3,
    kind: 'backpack',
    patternId: 'cardboard_jetpack',
    primary: { base: '#c99b6b', shadow: '#9e7246', light: '#e3ba8f' },
    accent: { base: '#a6aeb8', shadow: '#79828c', light: '#cfd6de' },
    secondary: { base: '#ff7038', shadow: '#cf4817', light: '#ffad7a' },
  },
  {
    id: 115,
    name: 'Literal Wooden Door',
    rarity: 'rare',
    unlockLevel: 7,
    kind: 'banner',
    patternId: 'wooden_door',
    primary: { base: '#9e6b43', shadow: '#734929', light: '#bf8b62' },
    accent: { base: '#e8c156', shadow: '#bd952f', light: '#ffe08a' },
  },
  {
    id: 116,
    name: 'Giant Soup Spoon',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'banner',
    patternId: 'giant_spoon',
    primary: { base: '#cdd6e0', shadow: '#9aa5b3', light: '#f2f7fc' },
    accent: { base: '#ffffff', shadow: '#dce3eb', light: '#ffffff' },
  },
  {
    id: 117,
    name: 'Metal Garbage Can',
    rarity: 'common',
    unlockLevel: 4,
    kind: 'backpack',
    patternId: 'garbage_can',
    primary: { base: '#9aa4b0', shadow: '#6f7985', light: '#c3ccd6' },
    accent: { base: '#79838f', shadow: '#535c66', light: '#a3adb8' },
  },
  {
    id: 118,
    name: 'Giant Wind-Up Key',
    rarity: 'epic',
    unlockLevel: 10,
    kind: 'backpack',
    patternId: 'windup_key',
    primary: { base: '#f0c44d', shadow: '#c49723', light: '#ffe28a' },
    accent: { base: '#fff3ba', shadow: '#e0c76e', light: '#ffffff' },
  },
  {
    id: 119,
    name: 'Pancake Stack',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'backpack',
    patternId: 'pancake_stack',
    primary: { base: '#e3aa62', shadow: '#b87f39', light: '#f7ca8d' },
    accent: { base: '#ffe56b', shadow: '#d9bc3b', light: '#fff6b8' },
    secondary: { base: '#9e5024', shadow: '#733513', light: '#c47141' },
  },
  {
    id: 120,
    name: 'Fire Extinguisher Jetpack',
    rarity: 'epic',
    unlockLevel: 11,
    kind: 'backpack',
    patternId: 'extinguisher_jetpack',
    primary: { base: '#de3b46', shadow: '#ab2029', light: '#ff6e78' },
    accent: { base: '#343842', shadow: '#1c1e24', light: '#575d6e' },
    secondary: { base: '#f0f5fa', shadow: '#c5d2de', light: '#ffffff' },
  },
];

// ============================================================================
// BATCH 2 RENDERERS (BACKPACKS 11–20)
// ============================================================================

// 11. Mini frog-face pouch
registerBackRenderer('frog_pouch', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  const white = back.secondary ?? { base: '#ffffff', shadow: '#dce3db', light: '#ffffff' };
  withBackTransform(ctx, skeleton, () => {
    const w = dir === 'side' ? 6.2 : dir === 'up' ? 11.4 : 15.6;
    const h = 9.4;
    const x = dir === 'side' ? -3.4 : -w * 0.5;
    const y = -4.2;

    // Bulging frog eyes perched on top of the pouch
    if (dir === 'side') {
      drawCelEllipse(ctx, -0.8, y - 0.8, 2.3, 2.2, back.primary, o, 0.9);
      drawCelEllipse(ctx, -1.2, y - 0.8, 1.3, 1.3, white, o, 0.65);
      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.arc(-1.5, y - 0.8, 0.65, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const eyeOffset = dir === 'up' ? 3.4 : 5.4;
      for (let side = -1; side <= 1; side += 2) {
        drawCelEllipse(ctx, side * eyeOffset, y - 0.8, 2.4, 2.2, back.primary, o, 0.9);
        if (dir === 'up') {
          drawCelEllipse(ctx, side * eyeOffset, y - 0.8, 1.35, 1.35, white, o, 0.65);
          ctx.fillStyle = o;
          ctx.beginPath();
          ctx.arc(side * eyeOffset, y - 0.8, 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Main rounded pouch body
    drawCelRoundedRect(ctx, x, y, w, h, 3.0, back.primary, o, OUTLINE_W);

    if (dir === 'up') {
      // Cute rosy cheeks & wide frog smile
      ctx.fillStyle = back.accent.base;
      ctx.beginPath();
      ctx.ellipse(-3.4, y + 4.4, 1.4, 0.85, 0, 0, Math.PI * 2);
      ctx.ellipse(3.4, y + 4.4, 1.4, 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.95;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, y + 3.4, 2.6, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  });
});

// 12. Kitchen toaster (toast pops up when jumping/dashing/celebrating)
registerBackRenderer('kitchen_toaster', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  const dark = back.secondary ?? { base: '#383d47', shadow: '#1f2229', light: '#5c6373' };
  const isPopped =
    skeleton.state === 'dash' ||
    skeleton.state === 'celebrate' ||
    (skeleton.state === 'walk' && skeleton.liftedFoot !== 'none');
  const toastLift = isPopped ? 3.6 : 1.0;

  withBackTransform(ctx, skeleton, () => {
    const w = dir === 'side' ? 6.6 : dir === 'up' ? 11.4 : 15.6;
    const h = 9.0;
    const x = dir === 'side' ? -3.6 : -w * 0.5;
    const y = -3.8;

    // Popping toast slice(s) sticking out the top slots
    const toastW = dir === 'side' ? 4.4 : 7.6;
    drawCelRoundedRect(
      ctx,
      x + (w - toastW) * 0.5,
      y - 2.6 - toastLift,
      toastW,
      4.4,
      1.2,
      back.accent,
      o,
      0.85
    );

    // Chrome toaster body
    drawCelRoundedRect(ctx, x, y, w, h, 2.4, back.primary, o, OUTLINE_W);

    // Side lever & dark base feet
    drawCelRoundedRect(ctx, x + 0.6, y + h - 1.2, w - 1.2, 1.5, 0.6, dark, o, 0.7);
    if (dir === 'side' || dir === 'up') {
      const lx = dir === 'side' ? x - 0.8 : x + w - 0.6;
      const ly = isPopped ? y + 2.2 : y + 5.2;
      drawCelRoundedRect(ctx, lx - 0.6, ly, 2.0, 1.4, 0.5, dark, o, 0.75);
    }
  });
});

// 13. Oversized AA battery
registerBackRenderer('aa_battery', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  const metal = back.secondary ?? palette.metal;
  withBackTransform(ctx, skeleton, () => {
    const w = dir === 'side' ? 5.6 : 7.6;
    const h = 13.6;
    const x = dir === 'side' ? -3.0 : -w * 0.5;
    const y = -6.8;

    // Positive metal terminal nub on top
    drawCelRoundedRect(ctx, x + w * 0.28, y - 1.6, w * 0.44, 2.0, 0.6, metal, o, 0.85);

    // Main cylindrical battery body
    drawCelRoundedRect(ctx, x, y, w, h, 1.6, back.primary, o, OUTLINE_W);

    // Iconic copper-gold top third band
    drawCelRoundedRect(ctx, x + 0.2, y + 0.2, w - 0.4, 4.4, 1.2, back.accent, o, 0.75);

    // Crisp "+" symbol on copper band
    if (dir !== 'down') {
      const cx = x + w * 0.5;
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 1.3, y + 2.4);
      ctx.lineTo(cx + 1.3, y + 2.4);
      ctx.moveTo(cx, y + 1.1);
      ctx.lineTo(cx, y + 3.7);
      ctx.stroke();
    }
  });
});

// 14. Cardboard jetpack held on with duct tape
registerBackRenderer('cardboard_jetpack', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  const flame = back.secondary ?? { base: '#ff7038', shadow: '#cf4817', light: '#ffad7a' };
  const thrust = skeleton.state === 'dash' ? 1.5 : skeleton.state === 'walk' ? 0.9 : 0.4;

  withBackTransform(ctx, skeleton, () => {
    const drawThruster = (tx: number): void => {
      // Cardboard tube canister
      drawCelRoundedRect(ctx, tx - 2.3, -5.6, 4.6, 10.6, 1.2, back.primary, o, 0.95);
      // Paper-cup nozzle cone
      ctx.beginPath();
      ctx.moveTo(tx - 1.8, 4.8);
      ctx.lineTo(tx + 1.8, 4.8);
      ctx.lineTo(tx + 2.5, 6.8);
      ctx.lineTo(tx - 2.5, 6.8);
      ctx.closePath();
      ctx.fillStyle = back.primary.shadow;
      ctx.fill();
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.85;
      ctx.stroke();

      // Cardboard cutout flame puff
      if (thrust > 0.5) {
        ctx.beginPath();
        ctx.moveTo(tx - 1.6, 6.8);
        ctx.lineTo(tx, 6.8 + 3.6 * thrust);
        ctx.lineTo(tx + 1.6, 6.8);
        ctx.closePath();
        ctx.fillStyle = flame.base;
        ctx.fill();
        ctx.strokeStyle = o;
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }
    };

    if (dir === 'side') {
      drawThruster(-1.0);
      // Silver duct tape strips wrapping the tube
      drawCelRoundedRect(ctx, -3.6, -2.2, 5.2, 1.7, 0.3, back.accent, o, 0.65);
      drawCelRoundedRect(ctx, -3.6, 1.6, 5.2, 1.7, 0.3, back.accent, o, 0.65);
    } else {
      const spread = dir === 'up' ? 3.2 : 6.2;
      drawThruster(-spread);
      drawThruster(spread);
      if (dir === 'up') {
        // Horizontal duct tape binding both cardboard tubes together
        drawCelRoundedRect(ctx, -5.8, -2.4, 11.6, 1.8, 0.3, back.accent, o, 0.7);
        drawCelRoundedRect(ctx, -5.8, 1.4, 11.6, 1.8, 0.3, back.accent, o, 0.7);
      }
    }
  });
});

// 15. A literal wooden door
registerBackRenderer('wooden_door', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  withBackTransform(ctx, skeleton, () => {
    const w = dir === 'side' ? 3.2 : 11.2;
    const h = 19.6;
    const x = dir === 'side' ? -2.8 : -w * 0.5;
    const y = -11.2;

    drawCelRoundedRect(ctx, x, y, w, h, 0.8, back.primary, o, OUTLINE_W);

    if (dir !== 'side') {
      // Classic recessed upper & lower door panels
      ctx.strokeStyle = back.primary.shadow;
      ctx.lineWidth = 0.8;
      ctx.strokeRect(x + 1.6, y + 1.8, w - 3.2, 6.4);
      ctx.strokeRect(x + 1.6, y + 10.0, w - 3.2, 7.6);
      // Brass doorknob
      drawCelEllipse(ctx, x + w - 2.0, y + 9.8, 1.1, 1.1, back.accent, o, 0.7);
    } else {
      // Side doorknob sticking out
      drawCelEllipse(ctx, x - 0.8, y + 9.8, 1.0, 1.0, back.accent, o, 0.7);
    }
  });
});

// 16. Giant silver soup spoon
registerBackRenderer('giant_spoon', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  withBackTransform(ctx, skeleton, () => {
    ctx.save();
    ctx.rotate(dir === 'side' ? -0.25 : 0.42);
    // Long metallic handle extending down-left
    drawCelCapsule(ctx, 0, -4.5, 0, 10.5, 1.35, back.primary, o, 0.95);
    // Oversized polished oval spoon bowl above the shoulder
    drawCelEllipse(ctx, 0, -9.2, 4.4, 5.8, back.primary, o, OUTLINE_W);
    // Concave inner bowl shine
    ctx.fillStyle = back.accent.base;
    ctx.beginPath();
    ctx.ellipse(-1.2, -10.4, 1.2, 2.4, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
});

// 17. Metal garbage can with lid
registerBackRenderer('garbage_can', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  withBackTransform(ctx, skeleton, () => {
    const w = dir === 'side' ? 6.8 : dir === 'up' ? 11.0 : 15.2;
    const h = 11.2;
    const x = dir === 'side' ? -3.6 : -w * 0.5;
    const y = -5.2;

    // Tapered corrugated metal can body
    drawCelRoundedRect(ctx, x, y, w, h, 1.4, back.primary, o, OUTLINE_W);

    // Vertical corrugated metal ridges
    ctx.strokeStyle = back.primary.shadow;
    ctx.lineWidth = 0.75;
    for (let rx = x + 2.2; rx < x + w - 1.4; rx += 2.2) {
      ctx.beginPath();
      ctx.moveTo(rx, y + 1.8);
      ctx.lineTo(rx, y + h - 1.4);
      ctx.stroke();
    }

    // Slightly askew metal lid + handle on top
    ctx.save();
    ctx.translate(x + w * 0.5, y - 0.6);
    ctx.rotate(0.08);
    drawCelRoundedRect(ctx, -w * 0.56, -1.2, w * 1.12, 2.2, 0.9, back.accent, o, 0.9);
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, -1.2, 1.8, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });
});

// 18. Giant wind-up toy key (spins deterministically while moving)
registerBackRenderer('windup_key', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  const spinPhase = skeleton.state === 'walk' || skeleton.state === 'dash' ? skeleton.frame : 0;
  const spinScaleY = Math.cos(spinPhase * 0.785); // smooth 3D-like key turn

  withBackTransform(ctx, skeleton, () => {
    if (dir === 'side') {
      // Shaft protruding backward from torso
      drawCelCapsule(ctx, 2.0, 0, -4.4, 0, 1.15, back.primary, o, 0.9);
      // Twin looped brass bow handle spinning vertically
      const ry = Math.max(1.2, Math.abs(spinScaleY) * 4.2);
      drawCelEllipse(ctx, -5.6, -ry * 0.85, 2.2, ry, back.primary, o, 0.9);
      drawCelEllipse(ctx, -5.6, ry * 0.85, 2.2, ry, back.primary, o, 0.9);
    } else if (dir === 'up') {
      // Center hub + twin large figure-8 wind-up loops
      const rot = spinPhase * 0.55;
      ctx.save();
      ctx.rotate(rot);
      drawCelEllipse(ctx, -4.6, 0, 3.8, 3.2, back.primary, o, OUTLINE_W);
      drawCelEllipse(ctx, 4.6, 0, 3.8, 3.2, back.primary, o, OUTLINE_W);
      // Inner cutouts
      ctx.fillStyle = palette.outline;
      ctx.beginPath();
      ctx.arc(-4.6, 0, 1.4, 0, Math.PI * 2);
      ctx.arc(4.6, 0, 1.4, 0, Math.PI * 2);
      ctx.fill();
      drawCelEllipse(ctx, 0, 0, 2.0, 2.0, back.accent, o, 0.85);
      ctx.restore();
    } else {
      // Front view: golden key loops peeking out both sides of torso
      drawCelEllipse(ctx, -8.8, 0, 2.8, 3.2, back.primary, o, 0.95);
      drawCelEllipse(ctx, 8.8, 0, 2.8, 3.2, back.primary, o, 0.95);
    }
  });
});

// 19. Tall stack of pancakes with melting butter
registerBackRenderer('pancake_stack', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  const syrup = back.secondary?.base ?? '#9e5024';
  withBackTransform(ctx, skeleton, () => {
    const cx = dir === 'side' ? -1.2 : 0;
    const rx = dir === 'side' ? 3.8 : dir === 'up' ? 5.8 : 7.8;

    // 4 stacked fluffy golden pancakes
    for (let i = 3; i >= 0; i -= 1) {
      const py = -4.2 + i * 2.8;
      drawCelEllipse(ctx, cx, py, rx, 2.0, back.primary, o, 0.9);
    }

    // Maple syrup dripping down the top pancakes
    ctx.fillStyle = syrup;
    ctx.beginPath();
    ctx.ellipse(cx, -4.4, rx * 0.72, 1.25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - rx * 0.4, -4.0);
    ctx.quadraticCurveTo(cx - rx * 0.45, -0.4, cx - rx * 0.25, 0.2);
    ctx.quadraticCurveTo(cx - rx * 0.08, -0.4, cx - rx * 0.12, -4.0);
    ctx.fill();

    // Square pat of melting yellow butter perched on top
    drawCelRoundedRect(ctx, cx - 2.0, -6.6, 4.0, 2.4, 0.5, back.accent, o, 0.75);
  });
});

// 20. Fire extinguisher jetpack
registerBackRenderer('extinguisher_jetpack', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  const foam = back.secondary ?? { base: '#f0f5fa', shadow: '#c5d2de', light: '#ffffff' };
  const spraying = skeleton.state === 'dash' || skeleton.state === 'walk';

  withBackTransform(ctx, skeleton, () => {
    const drawTank = (tx: number): void => {
      // Red pressurized cylinder
      drawCelRoundedRect(ctx, tx - 2.4, -5.6, 4.8, 10.6, 2.0, back.primary, o, 0.95);
      // Top valve handle & pressure gauge
      drawCelRoundedRect(ctx, tx - 1.4, -7.2, 2.8, 2.0, 0.5, back.accent, o, 0.8);
      // White safety label stripe
      ctx.fillStyle = foam.base;
      ctx.fillRect(tx - 1.8, -1.6, 3.6, 2.2);
      // Nozzle cone & white CO2 foam puff
      if (spraying) {
        drawCelEllipse(ctx, tx, 6.8, 2.2, 1.8, foam, o, 0.7);
        drawCelEllipse(ctx, tx + 0.6, 9.0, 1.6, 1.4, foam, o, 0.65);
      }
    };

    if (dir === 'side') {
      drawTank(-1.0);
    } else {
      const spread = dir === 'up' ? 3.2 : 6.4;
      drawTank(-spread);
      drawTank(spread);
    }
  });
});
