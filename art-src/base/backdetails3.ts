// base/backDetailsBatch3.ts — Batch 3 (Backpacks 21–30)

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
// BATCH 3 CATALOG (BACKPACKS 21–30)
// ============================================================================

export const BACKS_BATCH_3: readonly DetailedBackDef[] = [
  {
    id: 121,
    name: 'Mini Shopping Cart',
    rarity: 'common',
    unlockLevel: 3,
    kind: 'backpack',
    patternId: 'shopping_cart',
    primary: { base: '#c4cdd9', shadow: '#8e99a8', light: '#edf3fa' },
    accent: { base: '#e84855', shadow: '#bd2b37', light: '#ff808b' },
  },
  {
    id: 122,
    name: 'Giant #2 Pencil',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'banner',
    patternId: 'giant_pencil',
    primary: { base: '#ffd43b', shadow: '#d4ab17', light: '#fff099' },
    accent: { base: '#ff87a2', shadow: '#d65e79', light: '#ffc2d1' },
    secondary: { base: '#f2cfa0', shadow: '#cca674', light: '#ffe8c7' },
  },
  {
    id: 123,
    name: 'Plushie Keychain Bag',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'backpack',
    patternId: 'plush_keychain_bag',
    primary: { base: '#d9b8f5', shadow: '#b08ad4', light: '#f0e0ff' },
    accent: { base: '#ff9ec2', shadow: '#d67499', light: '#ffd4e4' },
    secondary: { base: '#ffe26a', shadow: '#d6b63b', light: '#fff4ba' },
  },
  {
    id: 124,
    name: 'Techwear Sling Bag',
    rarity: 'rare',
    unlockLevel: 7,
    kind: 'backpack',
    patternId: 'techwear_sling',
    primary: { base: '#2c303b', shadow: '#171921', light: '#4a5063' },
    accent: { base: '#ff6b35', shadow: '#cc4514', light: '#ff9e7a' },
  },
  {
    id: 125,
    name: 'Holographic Neon Wings',
    rarity: 'epic',
    unlockLevel: 12,
    kind: 'wings',
    patternId: 'holo_neon_wings',
    primary: { base: '#4df5ff', shadow: '#1ab8c4', light: '#b8fcff' },
    accent: { base: '#ff42b8', shadow: '#c41d86', light: '#ffa3dd' },
    secondary: { base: '#ffe659', shadow: '#d4b826', light: '#fff5b8' },
  },
  {
    id: 126,
    name: 'Potted Monstera Pack',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'backpack',
    patternId: 'potted_monstera',
    primary: { base: '#c97b52', shadow: '#9e5732', light: '#e89d76' },
    accent: { base: '#55ba59', shadow: '#358c39', light: '#85e089' },
  },
  {
    id: 127,
    name: 'Streamer Ring Light',
    rarity: 'rare',
    unlockLevel: 8,
    kind: 'banner',
    patternId: 'streamer_ring_light',
    primary: { base: '#ffffff', shadow: '#dce3eb', light: '#ffffff' },
    accent: { base: '#ff70c8', shadow: '#d4469d', light: '#ffbae6' },
    secondary: { base: '#343842', shadow: '#1c1e24', light: '#575d6e' },
  },
  {
    id: 128,
    name: 'Clear Y2K Inflatable Bag',
    rarity: 'rare',
    unlockLevel: 7,
    kind: 'backpack',
    patternId: 'clear_y2k_bag',
    primary: { base: '#d9f5ff', shadow: '#a6d8eb', light: '#ffffff' },
    accent: { base: '#ff85c2', shadow: '#d45996', light: '#ffc7e3' },
  },
  {
    id: 129,
    name: 'Gaming PC Tower',
    rarity: 'epic',
    unlockLevel: 13,
    kind: 'backpack',
    patternId: 'gaming_pc_tower',
    primary: { base: '#252833', shadow: '#12141c', light: '#42475c' },
    accent: { base: '#3df5ff', shadow: '#14b8c4', light: '#b8fcff' },
    secondary: { base: '#ff38a8', shadow: '#c41679', light: '#ff94d1' },
  },
  {
    id: 130,
    name: 'Mini Arcade Cabinet',
    rarity: 'epic',
    unlockLevel: 12,
    kind: 'backpack',
    patternId: 'mini_arcade',
    primary: { base: '#3a4678', shadow: '#222b52', light: '#5c6ba8' },
    accent: { base: '#ff5268', shadow: '#cc2b40', light: '#ff96a3' },
    secondary: { base: '#ffe052', shadow: '#d6b420', light: '#fff3a6' },
  },
];

// ============================================================================
// BATCH 3 RENDERERS (BACKPACKS 21–30)
// ============================================================================

// 21. Mini shopping cart strapped to the back
registerBackRenderer('shopping_cart', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  withBackTransform(ctx, skeleton, () => {
    const w = dir === 'side' ? 6.6 : dir === 'up' ? 11.2 : 14.8;
    const h = 7.4;
    const x = dir === 'side' ? -3.6 : -w * 0.5;
    const y = -4.2;

    // Push bar handle on top
    drawCelRoundedRect(ctx, x + 0.6, y - 1.6, w - 1.2, 1.6, 0.7, back.accent, o, 0.75);

    // Wire basket body
    drawCelRoundedRect(ctx, x, y, w, h, 1.6, back.primary, o, OUTLINE_W);

    // Wire basket grid bars
    ctx.strokeStyle = back.primary.shadow;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(x + 1.2, y + 2.5);
    ctx.lineTo(x + w - 1.2, y + 2.5);
    ctx.moveTo(x + 1.2, y + 5.0);
    ctx.lineTo(x + w - 1.2, y + 5.0);
    for (let gx = x + 2.8; gx < x + w - 1.0; gx += 2.8) {
      ctx.moveTo(gx, y + 0.6);
      ctx.lineTo(gx, y + h - 0.6);
    }
    ctx.stroke();

    // Rolling wheels at bottom corners
    drawCelEllipse(ctx, x + 1.8, y + h + 0.9, 1.2, 1.2, back.accent, o, 0.7);
    drawCelEllipse(ctx, x + w - 1.8, y + h + 0.9, 1.2, 1.2, back.accent, o, 0.7);
  });
});

// 22. Giant yellow #2 pencil
registerBackRenderer('giant_pencil', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  const wood = back.secondary ?? { base: '#f2cfa0', shadow: '#cca674', light: '#ffe8c7' };
  withBackTransform(ctx, skeleton, () => {
    ctx.save();
    ctx.rotate(dir === 'side' ? -0.35 : 0.38);

    // Pink eraser top
    drawCelRoundedRect(ctx, -1.9, -12.6, 3.8, 2.8, 1.0, back.accent, o, 0.85);
    // Silver metal ferrule band
    drawCelRoundedRect(ctx, -2.0, -10.0, 4.0, 1.8, 0.3, palette.metal, o, 0.8);
    // Yellow hexagonal pencil shaft
    drawCelRoundedRect(ctx, -2.0, -8.2, 4.0, 14.8, 0.5, back.primary, o, 0.9);
    // Sharpened wood cone tip + graphite lead point
    ctx.beginPath();
    ctx.moveTo(-2.0, 6.6);
    ctx.lineTo(2.0, 6.6);
    ctx.lineTo(0, 11.4);
    ctx.closePath();
    ctx.fillStyle = wood.base;
    ctx.fill();
    ctx.strokeStyle = o;
    ctx.lineWidth = 0.85;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-0.75, 9.6);
    ctx.lineTo(0.75, 9.6);
    ctx.lineTo(0, 11.4);
    ctx.closePath();
    ctx.fillStyle = o;
    ctx.fill();

    ctx.restore();
  });
});

// 23. Mini plushie keychain bag
registerBackRenderer('plush_keychain_bag', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  const star = back.secondary ?? { base: '#ffe26a', shadow: '#d6b63b', light: '#fff4ba' };
  withBackTransform(ctx, skeleton, () => {
    const cx = dir === 'side' ? -1.4 : 0;
    const rx = dir === 'side' ? 3.4 : dir === 'up' ? 5.6 : 7.6;

    // Clasp ring at top
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, -5.6, 1.6, 0, Math.PI * 2);
    ctx.stroke();

    // Pastel plush pouch
    drawCelEllipse(ctx, cx, 0.4, rx, 5.2, back.primary, o, OUTLINE_W);

    if (dir !== 'side') {
      // Cute dangling plushie charm hanging off the side
      const charmX = cx + rx + 1.2;
      drawCelEllipse(ctx, charmX, 2.2, 2.1, 2.0, back.accent, o, 0.8);
      drawCelEllipse(ctx, charmX - 1.3, 0.4, 0.9, 0.9, back.accent, o, 0.65);
      drawCelEllipse(ctx, charmX + 1.3, 0.4, 0.9, 0.9, back.accent, o, 0.65);
      // Star badge on bag
      ctx.fillStyle = star.base;
      ctx.beginPath();
      ctx.arc(cx, 0.4, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  });
});

// 24. Sleek cyberpunk techwear sling bag
registerBackRenderer('techwear_sling', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  withBackTransform(ctx, skeleton, () => {
    // Diagonal tactical sling strap across back
    drawCelCapsule(ctx, -4.4, -6.2, 4.6, 5.4, 1.35, back.primary, o, 0.85);

    const w = dir === 'side' ? 6.0 : dir === 'up' ? 10.2 : 14.2;
    const h = 8.4;
    const x = dir === 'side' ? -3.2 : -w * 0.5;
    const y = -2.4;

    drawCelRoundedRect(ctx, x, y, w, h, 2.0, back.primary, o, OUTLINE_W);

    // High-vis orange tactical pull-tab & buckle
    drawCelRoundedRect(ctx, x + w - 2.2, y + 1.6, 2.6, 1.4, 0.4, back.accent, o, 0.7);
    drawCelRoundedRect(ctx, x + 1.4, y + 3.2, w - 2.8, 1.2, 0.4, back.accent, o, 0.65);
  });
});

// 25. Floating holographic neon wings
registerBackRenderer('holo_neon_wings', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  const magenta = back.accent.base;
  const gold = back.secondary?.base ?? '#ffe659';
  const pulse = skeleton.state === 'walk' ? (skeleton.frame % 2 === 0 ? -0.12 : 0.12) : 0;

  withBackTransform(ctx, skeleton, () => {
    const drawHoloWing = (side: number, ox: number): void => {
      ctx.save();
      ctx.translate(ox, -1.6);
      ctx.rotate(side * (0.28 + pulse));

      // Sleek cyber-winged blade silhouette
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(side * 9.6, -5.2);
      ctx.lineTo(side * 7.4, -0.4);
      ctx.lineTo(side * 10.2, 1.2);
      ctx.lineTo(side * 5.8, 3.8);
      ctx.lineTo(0, 1.6);
      ctx.closePath();

      ctx.fillStyle = back.primary.base;
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = magenta;
      ctx.fillRect(side > 0 ? 3.5 : -11.0, -6.0, 7.5, 11.0);
      ctx.fillStyle = gold;
      ctx.fillRect(side > 0 ? 7.2 : -11.0, -6.0, 3.8, 11.0);
      ctx.restore();

      ctx.strokeStyle = o;
      ctx.lineWidth = 0.95;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    };

    if (dir === 'side') {
      drawHoloWing(-1, 1.2);
    } else {
      drawHoloWing(-1, -4.4);
      drawHoloWing(1, 4.4);
    }
  });
});

// 26. Tiny potted monstera plant / terrarium
registerBackRenderer('potted_monstera', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  withBackTransform(ctx, skeleton, () => {
    const cx = dir === 'side' ? -1.4 : 0;
    const py = 1.6;

    // Terracotta pot with rim
    const pw = dir === 'side' ? 5.6 : 8.4;
    drawCelRoundedRect(ctx, cx - pw * 0.5, py, pw, 5.2, 1.2, back.primary, o, 0.95);
    drawCelRoundedRect(ctx, cx - pw * 0.56, py - 1.2, pw * 1.12, 1.8, 0.7, back.primary, o, 0.85);

    // Lush green monstera leaves sprouting out of pot
    const drawLeaf = (lx: number, ly: number, rot: number, s: number): void => {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.scale(s, s);
      drawCelEllipse(ctx, 0, -2.6, 2.4, 3.2, back.accent, o, 0.8);
      // Leaf split cut
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(0, -0.4);
      ctx.lineTo(0, -4.8);
      ctx.moveTo(-1.8, -2.2);
      ctx.lineTo(-0.4, -2.2);
      ctx.moveTo(1.8, -3.2);
      ctx.lineTo(0.4, -3.2);
      ctx.stroke();
      ctx.restore();
    };

    drawLeaf(cx - 2.6, py - 1.0, -0.45, 0.92);
    drawLeaf(cx + 0.2, py - 1.2, 0.05, 1.05);
    drawLeaf(cx + 2.8, py - 1.0, 0.48, 0.9);
  });
});

// 27. Glowing streamer ring light on a stand
registerBackRenderer('streamer_ring_light', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  const dark = back.secondary ?? { base: '#343842', shadow: '#1c1e24', light: '#575d6e' };
  withBackTransform(ctx, skeleton, () => {
    const rx = dir === 'side' ? -2.2 : 4.2;
    const ry = -5.6;

    // Tripod stand pole
    drawCelCapsule(ctx, rx, ry + 4.2, rx, 6.2, 0.75, dark, o, 0.8);

    // Outer glowing ring light
    const ringRx = dir === 'side' ? 2.4 : 4.6;
    const ringRy = 4.6;
    ctx.strokeStyle = o;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(rx, ry, ringRx, ringRy, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = back.primary.base;
    ctx.lineWidth = 2.0;
    ctx.stroke();

    // Pink streamer glow accent along outer edge
    ctx.strokeStyle = back.accent.base;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(rx, ry, ringRx + 0.6, ringRy + 0.6, 0, 0, Math.PI * 2);
    ctx.stroke();
  });
});

// 28. Clear inflatable Y2K backpack
registerBackRenderer('clear_y2k_bag', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  withBackTransform(ctx, skeleton, () => {
    const w = dir === 'side' ? 6.4 : dir === 'up' ? 11.4 : 15.6;
    const h = 10.2;
    const x = dir === 'side' ? -3.4 : -w * 0.5;
    const y = -4.8;

    ctx.save();
    drawCelRoundedRect(ctx, x, y, w, h, 2.8, back.primary, o, OUTLINE_W);

    // Pink inflatable air-valve & glossy Y2K specular highlight
    drawCelEllipse(ctx, x + w - 1.6, y + h - 2.0, 1.1, 1.1, back.accent, o, 0.7);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 2.2, y + 2.2);
    ctx.lineTo(x + 4.8, y + 4.6);
    ctx.stroke();
    ctx.restore();
  });
});

// 29. Gaming PC tower with glowing RGB fans
registerBackRenderer('gaming_pc_tower', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  const cyan = back.accent.base;
  const pink = back.secondary?.base ?? '#ff38a8';
  withBackTransform(ctx, skeleton, () => {
    const w = dir === 'side' ? 6.4 : dir === 'up' ? 10.4 : 14.4;
    const h = 12.2;
    const x = dir === 'side' ? -3.4 : -w * 0.5;
    const y = -6.0;

    // Matte black PC chassis
    drawCelRoundedRect(ctx, x, y, w, h, 1.6, back.primary, o, OUTLINE_W);

    if (dir !== 'down') {
      // Glowing RGB fan rings on the rear/side panel
      const fanX = dir === 'side' ? x + w * 0.5 : x + w * 0.5;
      drawCelEllipse(ctx, fanX, y + 3.4, 2.4, 2.4, { base: cyan, shadow: cyan, light: cyan }, o, 0.75);
      drawCelEllipse(ctx, fanX, y + 8.6, 2.4, 2.4, { base: pink, shadow: pink, light: pink }, o, 0.75);
      // Fan center hubs
      ctx.fillStyle = back.primary.base;
      ctx.beginPath();
      ctx.arc(fanX, y + 3.4, 0.9, 0, Math.PI * 2);
      ctx.arc(fanX, y + 8.6, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  });
});

// 30. Mini retro arcade cabinet
registerBackRenderer('mini_arcade', (ctx, skeleton, back, palette, dir) => {
  const o = palette.outline;
  const screen = back.secondary ?? { base: '#ffe052', shadow: '#d6b420', light: '#fff3a6' };
  withBackTransform(ctx, skeleton, () => {
    const w = dir === 'side' ? 6.6 : dir === 'up' ? 10.6 : 14.8;
    const h = 12.4;
    const x = dir === 'side' ? -3.6 : -w * 0.5;
    const y = -6.2;

    // Red/coral marquee header + navy cabinet body
    drawCelRoundedRect(ctx, x, y, w, h, 1.8, back.primary, o, OUTLINE_W);
    drawCelRoundedRect(ctx, x + 0.4, y + 0.4, w - 0.8, 3.0, 1.0, back.accent, o, 0.8);

    if (dir === 'up') {
      // Glowing CRT screen + button deck
      drawCelRoundedRect(ctx, x + 1.8, y + 4.0, w - 3.6, 4.2, 0.8, screen, o, 0.75);
      ctx.fillStyle = back.accent.base;
      ctx.beginPath();
      ctx.arc(x + 3.6, y + 9.4, 0.75, 0, Math.PI * 2);
      ctx.arc(x + 5.8, y + 9.4, 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
  });
});
