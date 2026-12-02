// base/faceDetailsBatch3.ts — Batch 3 (Faces 21–30)

import {
  type DetailedFaceDef,
  drawBlushOvals,
  drawSparkleFour,
  registerFaceRenderer,
  withFaceTransform,
} from './faceDetails';

// ============================================================================
// BATCH 3 CATALOG (FACES 21–30)
// ============================================================================

export const FACES_BATCH_3: readonly DetailedFaceDef[] = [
  {
    id: 121,
    name: 'Tiny Center Face',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'dots',
    patternId: 'tiny_center',
    accent: '#f298a8',
  },
  {
    id: 122,
    name: 'Pixel Censor Bar',
    rarity: 'rare',
    unlockLevel: 8,
    kind: 'visor',
    patternId: 'censor_bar',
    accent: '#141418',
    secondary: '#363640',
  },
  {
    id: 123,
    name: 'Bombastic Side-Eye',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'fierce',
    patternId: 'bombastic_side_eye',
    accent: '#ffffff',
  },
  {
    id: 124,
    name: 'Overconfident Rizz',
    rarity: 'epic',
    unlockLevel: 10,
    kind: 'wink',
    patternId: 'rizz_smirk',
    accent: '#fff3a1',
  },
  {
    id: 125,
    name: '1000-Yard Stare',
    rarity: 'rare',
    unlockLevel: 9,
    kind: 'fierce',
    patternId: 'thousand_yard',
    accent: '#ffffff',
    secondary: '#7a758a',
  },
  {
    id: 126,
    name: 'Crying-Laughing',
    rarity: 'common',
    unlockLevel: 3,
    kind: 'happy',
    patternId: 'crying_laughing',
    accent: '#5cd6ff',
    secondary: '#ff708c',
  },
  {
    id: 127,
    name: 'Deadpan Skull',
    rarity: 'epic',
    unlockLevel: 11,
    kind: 'fierce',
    patternId: 'deadpan_skull',
    accent: '#211e26',
    secondary: '#ffffff',
  },
  {
    id: 128,
    name: 'Deal With It Shades',
    rarity: 'epic',
    unlockLevel: 13,
    kind: 'visor',
    patternId: 'deal_with_it',
    accent: '#111116',
    secondary: '#ffffff',
  },
  {
    id: 129,
    name: 'Chiseled Sigma',
    rarity: 'epic',
    unlockLevel: 14,
    kind: 'fierce',
    patternId: 'sigma_squint',
    accent: '#7a707d',
  },
  {
    id: 130,
    name: 'Shocked Meme Face',
    rarity: 'rare',
    unlockLevel: 7,
    kind: 'fierce',
    patternId: 'shocked_meme',
    accent: '#ffffff',
    secondary: '#f0788c',
  },
];

// ============================================================================
// BATCH 3 RENDERERS (FACES 21–30)
// ============================================================================

// 21. Tiny face shrunk into the dead center of the head
registerFaceRenderer('tiny_center', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    ctx.save();
    ctx.translate(isSide ? 1.0 : 0, 0.4);
    ctx.scale(0.46, 0.46);

    drawBlushOvals(ctx, isSide, face.accent, 1.4, 1.8, 0.9, 0.72);

    ctx.fillStyle = o;
    if (isSide) {
      ctx.beginPath();
      ctx.arc(0.8, -0.8, 1.35, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(-3.2, -0.8, 1.35, 0, Math.PI * 2);
      ctx.arc(3.2, -0.8, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = o;
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(isSide ? 1.2 : 0, 1.2, 1.5, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();

    ctx.restore();
  });
});

// 22. Pixelated black censor bar over the eyes
registerFaceRenderer('censor_bar', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    const bx = isSide ? -2.4 : -7.6;
    const bw = isSide ? 8.8 : 15.2;
    const by = -2.6;
    const bh = 3.8;

    // Main matte black censor bar
    ctx.fillStyle = face.accent;
    ctx.fillRect(bx, by, bw, bh);

    // Subtle pixelated gray mosaic blocks along the bar for authentic censor feel
    ctx.fillStyle = face.secondary ?? '#363640';
    const step = 1.9;
    for (let i = 0; i * step < bw - 1.2; i += 1) {
      const py = i % 2 === 0 ? by : by + bh * 0.5;
      ctx.fillRect(bx + i * step, py, step * 0.9, bh * 0.5);
    }

    // Crisp outer edge
    ctx.strokeStyle = '#09090c';
    ctx.lineWidth = 0.75;
    ctx.strokeRect(bx, by, bw, bh);

    // Neutral deadpan mouth underneath
    const mx = isSide ? 1.5 : 0;
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mx - 1.8, 2.7);
    ctx.lineTo(mx + 1.8, 2.7);
    ctx.stroke();
  });
});

// 23. "Bombastic side-eye" stare
registerFaceRenderer('bombastic_side_eye', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;

    const drawSideEye = (ex: number, lookDir: number): void => {
      // Narrow judgmental almond sclera
      ctx.fillStyle = face.accent;
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(ex, -0.7, 2.15, 1.45, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.clip();
      // Pupil shoved all the way to the far side corner
      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.arc(ex + lookDir * 1.35, -0.65, 0.95, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + lookDir * 1.1, -0.95, 0.28, 0, Math.PI * 2);
      ctx.fill();
      // Heavy flat upper eyelid
      ctx.fillStyle = palette.body.shadow;
      ctx.fillRect(ex - 2.6, -2.5, 5.2, 1.35);
      ctx.restore();

      // Re-stroke eye rim + flat upper lid line
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.ellipse(ex, -0.7, 2.15, 1.45, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ex - 2.3, -1.15);
      ctx.lineTo(ex + 2.3, -1.15);
      ctx.stroke();
    };

    if (isSide) {
      drawSideEye(0.7, -1);
    } else {
      drawSideEye(-3.7, 1);
      drawSideEye(3.7, 1);
      // Skeptical brows
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.95;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-5.8, -2.7);
      ctx.lineTo(-1.8, -2.9);
      ctx.moveTo(1.8, -3.1);
      ctx.lineTo(5.8, -2.5);
      ctx.stroke();
    }

    // Tightly pursed judgmental side-mouth
    const mx = isSide ? 1.6 : 0.8;
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mx - 1.9, 2.6);
    ctx.quadraticCurveTo(mx, 2.2, mx + 1.9, 2.7);
    ctx.stroke();
  });
});

// 24. Overconfident "rizz" smirk + raised eyebrow
registerFaceRenderer('rizz_smirk', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    ctx.strokeStyle = o;
    ctx.lineCap = 'round';

    const drawSultryEye = (ex: number): void => {
      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.ellipse(ex, -0.6, 1.95, 1.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.arc(ex + 0.35, -0.55, 0.85, 0, Math.PI * 2);
      ctx.fill();

      // Heavy confident half-lid
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(ex - 2.2, -1.2);
      ctx.lineTo(ex + 2.2, -1.0);
      ctx.stroke();
    };

    if (isSide) {
      drawSultryEye(0.7);
      // Dramatically arched eyebrow
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(-1.4, -2.8);
      ctx.quadraticCurveTo(0.8, -4.4, 2.6, -2.7);
      ctx.stroke();
    } else {
      drawSultryEye(-3.7);
      drawSultryEye(3.7);
      // Left brow low & intense, right brow cockily raised high
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(-5.8, -2.5);
      ctx.lineTo(-1.7, -2.2);
      ctx.moveTo(1.8, -2.9);
      ctx.quadraticCurveTo(3.9, -4.7, 5.9, -3.0);
      ctx.stroke();
    }

    // Cocky asymmetric smirk
    const mx = isSide ? 1.4 : 0;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(mx - 2.4, 2.7);
    ctx.quadraticCurveTo(mx + 0.6, 2.9, mx + 2.9, 1.5);
    ctx.stroke();

    // Little "rizz" star glint by the smirk
    drawSparkleFour(ctx, mx + 4.1, 1.2, 1.15, face.accent);
  });
});

// 25. "1000-yard stare" (wide eyes, tiny pupils, stress rings)
registerFaceRenderer('thousand_yard', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    const shadow = face.secondary ?? '#7a758a';

    const drawStareEye = (ex: number): void => {
      // Dark haunted under-eye stress rings
      ctx.strokeStyle = shadow;
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.arc(ex, -0.3, 2.75, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ex, 0.45, 2.45, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();

      // Wide unblinking white sclera
      ctx.fillStyle = face.accent;
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.arc(ex, -0.8, 2.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tiny horrified pinpoint pupil
      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.arc(ex, -0.8, 0.45, 0, Math.PI * 2);
      ctx.fill();
    };

    if (isSide) {
      drawStareEye(0.8);
    } else {
      drawStareEye(-3.7);
      drawStareEye(3.7);
    }

    // Hollow flat line mouth
    const mx = isSide ? 1.5 : 0;
    ctx.strokeStyle = o;
    ctx.lineWidth = 0.95;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mx - 2.0, 3.0);
    ctx.lineTo(mx + 2.0, 3.0);
    ctx.stroke();
  });
});

// 26. Crying-laughing emoji face
registerFaceRenderer('crying_laughing', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    ctx.strokeStyle = o;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Squeezed laughing eyes (curved high)
    ctx.lineWidth = 1.25;
    if (isSide) {
      ctx.beginPath();
      ctx.moveTo(-0.7, -0.3);
      ctx.quadraticCurveTo(0.8, -2.5, 2.3, -0.3);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-5.4, -0.3);
      ctx.quadraticCurveTo(-3.7, -2.6, -2.0, -0.3);
      ctx.moveTo(2.0, -0.3);
      ctx.quadraticCurveTo(3.7, -2.6, 5.4, -0.3);
      ctx.stroke();
    }

    // Giant teardrop-shaped cyan tears shooting diagonally outward
    const drawTear = (tx: number, ty: number, angle: number): void => {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(angle);
      ctx.fillStyle = face.accent;
      ctx.strokeStyle = '#2d8db8';
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(0, -1.6);
      ctx.quadraticCurveTo(1.5, 0.4, 0, 1.7);
      ctx.quadraticCurveTo(-1.5, 0.4, 0, -1.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-0.35, 0.3, 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    if (isSide) {
      drawTear(-1.4, 0.8, 0.9);
    } else {
      drawTear(-6.2, 0.7, 0.85);
      drawTear(6.2, 0.7, -0.85);
    }

    // Wide open laughing mouth with top white teeth and pink tongue
    const mx = isSide ? 1.5 : 0;
    const mw = isSide ? 2.6 : 3.6;
    ctx.beginPath();
    ctx.moveTo(mx - mw, 1.3);
    ctx.lineTo(mx + mw, 1.3);
    ctx.quadraticCurveTo(mx, 5.4, mx - mw, 1.3);
    ctx.closePath();
    ctx.fillStyle = '#5c192a';
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mx - mw, 1.3, mw * 2, 1.15);
    ctx.fillStyle = face.secondary ?? '#ff708c';
    ctx.beginPath();
    ctx.ellipse(mx, 4.2, mw * 0.65, 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = o;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(mx - mw, 1.3);
    ctx.lineTo(mx + mw, 1.3);
    ctx.quadraticCurveTo(mx, 5.4, mx - mw, 1.3);
    ctx.closePath();
    ctx.stroke();
  });
});

// 27. Deadpan skull-emoji vibe
registerFaceRenderer('deadpan_skull', (ctx, skeleton, face, _palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const dark = face.accent;
    ctx.fillStyle = dark;

    // Oversized hollow dark skull eye sockets
    if (isSide) {
      ctx.beginPath();
      ctx.ellipse(0.8, -0.8, 2.0, 2.35, -0.1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(-3.6, -0.8, 2.25, 2.45, -0.12, 0, Math.PI * 2);
      ctx.ellipse(3.6, -0.8, 2.25, 2.45, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }

    // Upside-down heart / triangle nasal cavity
    const nx = isSide ? 2.2 : 0;
    ctx.beginPath();
    ctx.moveTo(nx, 0.6);
    ctx.lineTo(nx - 0.95, 2.1);
    ctx.lineTo(nx + 0.95, 2.1);
    ctx.closePath();
    ctx.fill();

    // Segmented skull teeth row
    const mx = isSide ? 1.4 : 0;
    const mw = isSide ? 2.4 : 3.4;
    ctx.strokeStyle = dark;
    ctx.lineWidth = 0.95;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mx - mw, 3.4);
    ctx.lineTo(mx + mw, 3.4);
    for (let x = mx - mw + 0.9; x <= mx + mw - 0.8; x += 1.4) {
      ctx.moveTo(x, 2.75);
      ctx.lineTo(x, 4.1);
    }
    ctx.stroke();
  });
});

// 28. Permanently glued-on pixelated "Deal With It" shades
registerFaceRenderer('deal_with_it', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    const black = face.accent;
    const white = face.secondary ?? '#ffffff';

    ctx.fillStyle = black;
    if (isSide) {
      // Side profile stepped pixel shades
      ctx.fillRect(-3.8, -2.2, 10.6, 1.4);
      ctx.fillRect(-0.8, -0.8, 6.8, 1.5);
      ctx.fillRect(0.4, 0.7, 4.4, 1.1);
      // White pixel glints
      ctx.fillStyle = white;
      ctx.fillRect(0.6, -0.7, 1.1, 1.1);
      ctx.fillRect(2.0, 0.2, 1.0, 1.0);
    } else {
      // Top frame bridge
      ctx.fillRect(-7.6, -2.3, 15.2, 1.4);
      // Left & right stepped pixel lenses
      ctx.fillRect(-6.8, -0.9, 5.6, 1.5);
      ctx.fillRect(-5.6, 0.6, 3.4, 1.1);
      ctx.fillRect(1.2, -0.9, 5.6, 1.5);
      ctx.fillRect(2.2, 0.6, 3.4, 1.1);

      // Iconic diagonal white 8-bit reflection pixels on both lenses
      ctx.fillStyle = white;
      ctx.fillRect(-5.6, -0.9, 1.1, 1.1);
      ctx.fillRect(-4.5, 0.2, 1.1, 1.1);
      ctx.fillRect(2.4, -0.9, 1.1, 1.1);
      ctx.fillRect(3.5, 0.2, 1.1, 1.1);
    }

    // Cool unbothered smirk underneath
    const mx = isSide ? 1.5 : 0;
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mx - 2.0, 3.1);
    ctx.quadraticCurveTo(mx + 0.5, 3.2, mx + 2.3, 2.4);
    ctx.stroke();
  });
});

// 29. Chiseled "sigma" squint & jawline
registerFaceRenderer('sigma_squint', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    const contour = face.accent;

    // Intense narrowed hunter-eye squint
    const drawSquintEye = (ex: number, slope: number): void => {
      ctx.strokeStyle = o;
      ctx.lineWidth = 1.15;
      ctx.lineCap = 'round';
      // Heavy furrowed brow pressing right over eye
      ctx.beginPath();
      ctx.moveTo(ex - 2.2, -2.2 - slope);
      ctx.lineTo(ex + 2.2, -2.2 + slope);
      ctx.stroke();

      // Narrow slit eye
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ex - 1.9, -1.2, 3.8, 1.2);
      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.arc(ex, -0.6, 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 0.85;
      ctx.strokeRect(ex - 1.9, -1.2, 3.8, 1.2);
    };

    if (isSide) {
      drawSquintEye(0.8, 0.35);
      // Chiseled hollow cheekbone contour
      ctx.strokeStyle = contour;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-2.6, 1.0);
      ctx.lineTo(-0.4, 3.0);
      ctx.lineTo(1.8, 4.4);
      ctx.stroke();
    } else {
      drawSquintEye(-3.7, 0.45);
      drawSquintEye(3.7, -0.45);
      // Sculpted hollow cheekbones + sharp chin cleft
      ctx.strokeStyle = contour;
      ctx.lineWidth = 0.85;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6.4, 1.0);
      ctx.lineTo(-4.4, 3.4);
      ctx.moveTo(6.4, 1.0);
      ctx.lineTo(4.4, 3.4);
      // Chin cleft
      ctx.moveTo(0, 4.2);
      ctx.lineTo(0, 5.0);
      ctx.stroke();
    }

    // Pursed "mewing" sigma lips
    const mx = isSide ? 1.6 : 0;
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.05;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mx - 1.8, 2.3);
    ctx.quadraticCurveTo(mx, 1.7, mx + 1.8, 2.3);
    ctx.moveTo(mx - 1.2, 3.1);
    ctx.quadraticCurveTo(mx, 3.4, mx + 1.2, 3.1);
    ctx.stroke();
  });
});

// 30. Shocked open-mouth meme face
registerFaceRenderer('shocked_meme', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;

    const drawShockEye = (ex: number): void => {
      // High shocked eyebrow
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.95;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex, -2.8, 1.8, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();

      // Big wide-open white eye
      ctx.fillStyle = face.accent;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.ellipse(ex, -1.2, 2.0, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.arc(ex, -1.2, 0.72, 0, Math.PI * 2);
      ctx.fill();
    };

    if (isSide) {
      drawShockEye(0.8);
    } else {
      drawShockEye(-3.7);
      drawShockEye(3.7);
    }

    // Jaw-dropped wide rounded-rectangle shocked mouth
    const mx = isSide ? 1.5 : 0;
    const mw = isSide ? 2.2 : 3.2;
    ctx.fillStyle = '#3d101b';
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.ellipse(mx, 2.9, mw, 2.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.clip();
    // Top & bottom teeth strips + tongue
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mx - mw, 0.4, mw * 2, 0.9);
    ctx.fillStyle = face.secondary ?? '#f0788c';
    ctx.beginPath();
    ctx.ellipse(mx, 4.7, mw * 0.75, 1.25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = o;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.ellipse(mx, 2.9, mw, 2.45, 0, 0, Math.PI * 2);
    ctx.stroke();
  });
});
