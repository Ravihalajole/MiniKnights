// Detailed back patterns, batch 1.
import {
  type DetailedBackDef,
  registerBackRenderer,
  withBackTransform,
  drawMiniHeartBadge,
} from './backDetails';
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

// BATCH 1 RENDERERS (BACKPACKS 1–10)
// ============================================================================

// 1. Clear "ita bag" filled with pins and plushies
registerBackRenderer('ita_bag', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  const star = back.secondary?.base ?? '#ffe275';
  withBackTransform(ctx, skeleton, () => {
    if (dir === 'side') {
      drawCelRoundedRect(ctx, -3.4, -5.6, 6.4, 11.2, 2.2, back.primary, o, OUTLINE_W);
      // Clear PVC side window
      drawCelRoundedRect(ctx, -3.6, -4.0, 4.4, 8.0, 1.4, back.accent, o, 0.8);
      // Tiny pin + plush peeking inside
      drawMiniHeartBadge(ctx, -1.6, -1.6, 0.72, '#ff6b95', o);
      ctx.fillStyle = star;
      ctx.beginPath();
      ctx.arc(-1.4, 1.6, 1.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.55;
      ctx.stroke();
    } else if (dir === 'up') {
      drawCelRoundedRect(ctx, -6.2, -5.6, 12.4, 11.4, 2.8, back.primary, o, OUTLINE_W);
      // Heart-bordered clear display window
      drawCelRoundedRect(ctx, -4.8, -4.2, 9.6, 8.4, 2.0, back.accent, o, 0.85);
      // Enamel pins & mini plush inside window
      drawMiniHeartBadge(ctx, -2.2, -1.8, 0.85, '#ff6b95', o);
      drawCelEllipse(ctx, 2.0, -1.6, 1.5, 1.5, back.secondary ?? back.primary, o, 0.65);
      // Mini bear plush tucked in lower window
      drawCelEllipse(ctx, -1.8, 2.0, 1.6, 1.4, { base: '#c99363', shadow: '#9c6a3f', light: '#e8b689' }, o, 0.6);
      drawCelEllipse(ctx, 2.1, 1.8, 1.4, 1.4, { base: '#99d6ff', shadow: '#6bb0de', light: '#ccf0ff' }, o, 0.6);
      // Glossy diagonal PVC window shine
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-3.6, -2.6);
      ctx.lineTo(-1.4, -3.6);
      ctx.stroke();
    } else {
      // Front view: pastel bag edges peeking out
      drawCelRoundedRect(ctx, -8.4, -5.0, 16.8, 10.2, 2.8, back.primary, o, OUTLINE_W);
    }
  });
});

// 2. Strawberry-shaped mini backpack
registerBackRenderer('strawberry_pack', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  const seed = back.secondary?.base ?? '#fff0b8';
  withBackTransform(ctx, skeleton, () => {
    const drawBerryBody = (w: number, h: number): void => {
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.48);
      ctx.bezierCurveTo(w * 0.62, -h * 0.54, w * 0.6, h * 0.25, 0, h * 0.54);
      ctx.bezierCurveTo(-w * 0.6, h * 0.25, -w * 0.62, -h * 0.54, 0, -h * 0.48);
      ctx.closePath();
      ctx.fillStyle = back.primary.base;
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = back.primary.shadow;
      ctx.fillRect(w * 0.14, -h * 0.6, w * 0.6, h * 1.2);
      ctx.restore();
      ctx.strokeStyle = o;
      ctx.lineWidth = OUTLINE_W;
      ctx.lineJoin = 'round';
      ctx.stroke();
    };

    if (dir === 'side') {
      ctx.save();
      ctx.translate(-0.6, 0.2);
      drawBerryBody(7.8, 11.4);
      ctx.fillStyle = seed;
      ctx.beginPath();
      ctx.arc(-1.4, -0.8, 0.48, 0, Math.PI * 2);
      ctx.arc(0.4, 1.4, 0.48, 0, Math.PI * 2);
      ctx.arc(-1.2, 3.0, 0.45, 0, Math.PI * 2);
      ctx.fill();
      drawCelEllipse(ctx, 0, -5.0, 3.4, 1.5, back.accent, o, 0.85);
      ctx.restore();
    } else if (dir === 'up') {
      drawBerryBody(12.2, 11.8);
      // Cute golden strawberry seeds
      ctx.fillStyle = seed;
      const seeds: readonly [number, number][] = [
        [-2.6, -1.6],
        [0, -1.0],
        [2.6, -1.6],
        [-1.8, 1.4],
        [1.8, 1.4],
        [0, 3.6],
      ];
      for (let i = 0; i < seeds.length; i += 1) {
        const [sx, sy] = seeds[i]!;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 0.45, 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Leafy green calyx flap on top
      drawCelEllipse(ctx, -2.6, -5.0, 2.4, 1.3, back.accent, o, 0.8, -0.3);
      drawCelEllipse(ctx, 2.6, -5.0, 2.4, 1.3, back.accent, o, 0.8, 0.3);
      drawCelEllipse(ctx, 0, -5.4, 1.8, 1.5, back.accent, o, 0.8);
    } else {
      drawBerryBody(16.6, 10.6);
      drawCelEllipse(ctx, -5.4, -4.6, 2.4, 1.2, back.accent, o, 0.8, -0.3);
      drawCelEllipse(ctx, 5.4, -4.6, 2.4, 1.2, back.accent, o, 0.8, 0.3);
    }
  });
});

// 3. Tiny fairy or angel wings
registerBackRenderer('tiny_fairy_wings', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  const flutter = skeleton.state === 'walk' ? (skeleton.frame % 2 === 0 ? -0.14 : 0.14) : 0;
  withBackTransform(ctx, skeleton, () => {
    const drawWingPair = (side: number, ox: number): void => {
      ctx.save();
      ctx.translate(ox, -1.4);
      ctx.rotate(side * (0.24 + flutter));
      // Upper gossamer fairy wing
      ctx.save();
      ctx.globalAlpha = 0.88;
      drawCelEllipse(ctx, side * 4.4, -2.0, 4.8, 2.4, back.primary, o, 0.9, side * -0.35);
      // Lower pastel petal wing
      drawCelEllipse(ctx, side * 3.4, 1.4, 3.6, 1.8, back.accent, o, 0.85, side * 0.25);
      ctx.restore();
      ctx.restore();
    };

    if (dir === 'side') {
      drawWingPair(-1, 1.2);
    } else {
      drawWingPair(-1, -4.6);
      drawWingPair(1, 4.6);
    }
  });
});

// 4. Sleeping cat curled up on the back
registerBackRenderer('sleeping_cat', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  const stripe = back.secondary?.base ?? '#c96f32';
  withBackTransform(ctx, skeleton, () => {
    if (dir === 'side') {
      // Curled orange tabby loaf resting on the back
      drawCelEllipse(ctx, -1.0, 0.4, 4.2, 5.2, back.primary, o, OUTLINE_W);
      drawCelEllipse(ctx, -0.4, -3.6, 2.8, 2.4, back.primary, o, 0.9);
      // Tiny cat ear
      drawCelEllipse(ctx, 0.6, -5.8, 1.1, 1.4, back.primary, o, 0.75, 0.2);
      // Curled tail tucked under
      drawCelCapsule(ctx, -2.6, 4.2, 1.2, 5.0, 1.2, back.primary, o, 0.8);
    } else if (dir === 'up') {
      // Cozy curled-up sleeping tabby ball
      drawCelEllipse(ctx, 0, 0.2, 6.2, 5.4, back.primary, o, OUTLINE_W);
      // Tabby back stripes
      ctx.strokeStyle = stripe;
      ctx.lineWidth = 1.05;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-2.6, -3.4);
      ctx.lineTo(-1.4, -1.2);
      ctx.moveTo(0.2, -3.8);
      ctx.lineTo(0.6, -1.4);
      ctx.moveTo(2.8, -3.0);
      ctx.lineTo(2.0, -1.0);
      ctx.stroke();
      // Tucked sleeping head + ears + closed eyes
      drawCelEllipse(ctx, -1.8, 1.6, 3.0, 2.4, back.primary, o, 0.9);
      drawCelEllipse(ctx, -3.6, -0.4, 1.1, 1.3, back.primary, o, 0.75, -0.3);
      drawCelEllipse(ctx, -0.2, -0.5, 1.1, 1.3, back.primary, o, 0.75, 0.3);
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.arc(-2.6, 1.6, 0.7, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.arc(-0.8, 1.6, 0.7, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
      // Wrapped fluffy tail
      drawCelCapsule(ctx, 3.6, 3.0, 1.0, 4.6, 1.25, back.accent, o, 0.8);
    } else {
      // Front view: cat ears & tail peeking around torso
      drawCelEllipse(ctx, -7.2, -2.6, 2.2, 2.4, back.primary, o, 0.9);
      drawCelEllipse(ctx, 7.2, 2.0, 2.0, 1.6, back.accent, o, 0.85);
    }
  });
});

// 5. Plush teddy bear hugging the character's back
registerBackRenderer('hugging_teddy', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  const bow = back.secondary ?? back.accent;
  withBackTransform(ctx, skeleton, () => {
    if (dir === 'side') {
      drawCelEllipse(ctx, -1.4, 1.4, 3.4, 4.6, back.primary, o, OUTLINE_W);
      drawCelEllipse(ctx, -1.0, -3.6, 3.2, 3.0, back.primary, o, 0.95);
      drawCelEllipse(ctx, -2.4, -6.0, 1.4, 1.4, back.primary, o, 0.8);
      // Teddy arm reaching forward to hug
      drawCelCapsule(ctx, -0.6, -0.2, 3.2, -0.8, 1.35, back.primary, o, 0.85);
    } else if (dir === 'up') {
      // Hugging arms reaching around shoulders
      drawCelCapsule(ctx, -4.4, -1.2, -7.2, -2.8, 1.45, back.primary, o, 0.85);
      drawCelCapsule(ctx, 4.4, -1.2, 7.2, -2.8, 1.45, back.primary, o, 0.85);
      // Plump teddy body & stubby legs
      drawCelEllipse(ctx, -2.8, 5.2, 1.8, 1.6, back.primary, o, 0.85);
      drawCelEllipse(ctx, 2.8, 5.2, 1.8, 1.6, back.primary, o, 0.85);
      drawCelEllipse(ctx, 0, 1.4, 4.8, 4.6, back.primary, o, OUTLINE_W);
      // Round teddy head + ears
      drawCelEllipse(ctx, -3.4, -6.2, 1.5, 1.5, back.primary, o, 0.8);
      drawCelEllipse(ctx, 3.4, -6.2, 1.5, 1.5, back.primary, o, 0.8);
      drawCelEllipse(ctx, 0, -3.6, 3.8, 3.4, back.primary, o, 0.95);
      // Red ribbon bow on teddy's neck
      drawCelEllipse(ctx, 0, -0.4, 1.8, 1.0, bow, o, 0.7);
    } else {
      // Front view: teddy paws hugging around the sides
      drawCelEllipse(ctx, -7.8, -1.4, 2.0, 1.6, back.primary, o, 0.9);
      drawCelEllipse(ctx, 7.8, -1.4, 2.0, 1.6, back.primary, o, 0.9);
    }
  });
});

// 6. Giant pastel ribbon bow
registerBackRenderer('giant_back_bow', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  withBackTransform(ctx, skeleton, () => {
    if (dir === 'side') {
      // Side profile of giant bow loop + flowing tail
      drawCelEllipse(ctx, -3.6, -1.2, 3.8, 4.2, back.primary, o, OUTLINE_W, -0.2);
      drawCelRoundedRect(ctx, -5.2, 1.6, 3.2, 7.4, 1.0, back.primary, o, 0.9);
      drawCelEllipse(ctx, -0.4, -0.8, 1.8, 2.0, back.accent, o, 0.85);
    } else {
      // Flowing ribbon tails hanging down
      for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.moveTo(side * 1.2, 0.6);
        ctx.lineTo(side * 6.4, 9.6);
        ctx.lineTo(side * 3.4, 8.2);
        ctx.lineTo(side * 1.4, 9.8);
        ctx.lineTo(side * 0.2, 1.2);
        ctx.closePath();
        ctx.fillStyle = back.primary.shadow;
        ctx.fill();
        ctx.strokeStyle = o;
        ctx.lineWidth = 0.95;
        ctx.lineJoin = 'round';
        ctx.stroke();

        // Huge oversized satin bow loops
        ctx.beginPath();
        ctx.moveTo(0, -0.6);
        ctx.bezierCurveTo(side * 4.4, -6.4, side * 11.4, -5.0, side * 10.6, 0.4);
        ctx.bezierCurveTo(side * 10.0, 4.8, side * 4.2, 3.6, 0, 0.8);
        ctx.closePath();
        ctx.fillStyle = back.primary.base;
        ctx.fill();
        ctx.strokeStyle = o;
        ctx.lineWidth = OUTLINE_W;
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
      drawCelEllipse(ctx, 0, 0, 2.4, 2.2, back.accent, o, 0.9);
    }
  });
});

// 7. Mini woven picnic basket
registerBackRenderer('picnic_basket', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  withBackTransform(ctx, skeleton, () => {
    const w = dir === 'side' ? 6.4 : dir === 'up' ? 11.6 : 15.6;
    const h = 9.4;
    const x = dir === 'side' ? -3.4 : -w * 0.5;
    const y = -4.2;

    // Arched wicker handle on top
    ctx.strokeStyle = o;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y + 0.4, w * 0.28, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = back.primary.base;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Basket body
    drawCelRoundedRect(ctx, x, y, w, h, 1.8, back.primary, o, OUTLINE_W);

    // Woven crosshatch wicker lines
    ctx.strokeStyle = back.primary.shadow;
    ctx.lineWidth = 0.65;
    for (let wy = y + 3.4; wy < y + h - 1.2; wy += 2.2) {
      ctx.beginPath();
      ctx.moveTo(x + 1.0, wy);
      ctx.lineTo(x + w - 1.0, wy);
      ctx.stroke();
    }

    // Red-and-white gingham picnic cloth peeking under the lid
    roundedRectPath(ctx, x - 0.4, y - 0.6, w + 0.8, 2.8, 1.0);
    ctx.fillStyle = back.secondary?.base ?? '#ffffff';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = back.accent.base;
    for (let cx = x; cx < x + w + 2; cx += 2.6) {
      ctx.fillRect(cx, y - 0.6, 1.3, 2.8);
    }
    ctx.restore();
    ctx.strokeStyle = o;
    ctx.lineWidth = 0.85;
    ctx.stroke();
  });
});

// 8. Fluffy cloud with a tiny rainbow
registerBackRenderer('cloud_rainbow', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  const blue = back.secondary?.base ?? '#73d6ff';
  withBackTransform(ctx, skeleton, () => {
    const cx = dir === 'side' ? -1.4 : 0;
    // Tiny pastel rainbow arching out the top of the cloud
    const r = dir === 'side' ? 4.4 : 6.2;
    const bands: readonly [string, number][] = [
      [back.accent.base, r],
      ['#ffe26a', r - 1.2],
      [blue, r - 2.4],
    ];
    for (let i = 0; i < bands.length; i += 1) {
      const [col, rad] = bands[i]!;
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, -2.0, rad, Math.PI, Math.PI * 2);
      ctx.stroke();
    }

    // Fluffy cumulus cloud puffs
    if (dir === 'side') {
      drawCelEllipse(ctx, cx - 1.4, 0.4, 3.2, 2.8, back.primary, o, 0.9);
      drawCelEllipse(ctx, cx + 1.0, -0.6, 3.0, 2.8, back.primary, o, 0.9);
      drawCelEllipse(ctx, cx, 1.8, 3.8, 2.2, back.primary, o, 0.9);
    } else {
      drawCelEllipse(ctx, -4.6, 0.4, 3.6, 3.0, back.primary, o, 0.95);
      drawCelEllipse(ctx, 4.6, 0.4, 3.6, 3.0, back.primary, o, 0.95);
      drawCelEllipse(ctx, 0, -1.0, 4.2, 3.4, back.primary, o, 0.95);
      drawCelEllipse(ctx, 0, 1.6, 6.2, 2.4, back.primary, o, 0.95);
    }
  });
});

// 9. Spotted red mushroom cap
registerBackRenderer('mushroom_cap', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  withBackTransform(ctx, skeleton, () => {
    if (dir === 'side') {
      // Domed red toadstool shell on back
      drawCelEllipse(ctx, -1.6, 0, 4.4, 5.8, back.primary, o, OUTLINE_W);
      ctx.fillStyle = back.accent.base;
      ctx.beginPath();
      ctx.arc(-3.2, -2.0, 1.3, 0, Math.PI * 2);
      ctx.arc(-2.6, 2.2, 1.4, 0, Math.PI * 2);
      ctx.arc(-0.4, -0.2, 1.1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const rx = dir === 'up' ? 7.2 : 9.0;
      const ry = 5.8;
      // Cream gill underside peeking at bottom
      drawCelEllipse(ctx, 0, 3.2, rx * 0.78, 2.4, back.accent, o, 0.9);
      // Big round spotted red cap
      drawCelEllipse(ctx, 0, -0.4, rx, ry, back.primary, o, OUTLINE_W);
      ctx.fillStyle = back.accent.base;
      ctx.beginPath();
      ctx.arc(-3.6, -2.0, 1.6, 0, Math.PI * 2);
      ctx.arc(3.4, -1.6, 1.4, 0, Math.PI * 2);
      ctx.arc(0.2, 1.6, 1.75, 0, Math.PI * 2);
      ctx.arc(-4.2, 2.0, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  });
});

// 10. Bee wings with a tiny honey pot
registerBackRenderer('bee_honey_pot', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  const wing = back.secondary ?? { base: '#e0f5ff', shadow: '#b3dcf0', light: '#ffffff' };
  const buzz = skeleton.state === 'walk' && skeleton.frame % 2 === 1 ? 0.14 : -0.06;
  withBackTransform(ctx, skeleton, () => {
    // Translucent bee wings behind the honey pot
    if (dir === 'side') {
      drawCelEllipse(ctx, -2.4, -4.4, 4.0, 2.1, wing, o, 0.85, -0.35 + buzz);
    } else {
      drawCelEllipse(ctx, -6.8, -4.0, 4.2, 2.2, wing, o, 0.85, -0.3 - buzz);
      drawCelEllipse(ctx, 6.8, -4.0, 4.2, 2.2, wing, o, 0.85, 0.3 + buzz);
    }

    // Plump ceramic honey pot with golden honey dripping over the rim
    const px = dir === 'side' ? -1.0 : 0;
    const prx = dir === 'side' ? 3.4 : 4.8;
    drawCelEllipse(ctx, px, 1.2, prx, 4.4, back.primary, o, OUTLINE_W);
    // Pot rim
    drawCelRoundedRect(ctx, px - prx * 0.72, -3.6, prx * 1.44, 1.8, 0.8, back.primary, o, 0.85);
    // Dripping golden honey glaze
    ctx.fillStyle = back.accent.base;
    ctx.strokeStyle = o;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(px - prx * 0.65, -2.6);
    ctx.lineTo(px + prx * 0.65, -2.6);
    ctx.lineTo(px + prx * 0.55, -0.6);
    ctx.quadraticCurveTo(px + 1.0, 1.4, px, -0.4);
    ctx.quadraticCurveTo(px - 1.4, 2.2, px - prx * 0.55, -0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });
});
