// base/faceDetailsBatch2.ts — Batch 2 (Faces 11–20)

import {
  type DetailedFaceDef,
  drawBlushOvals,
  registerFaceRenderer,
  withFaceTransform,
} from './faceDetails';

// ============================================================================
// BATCH 2 CATALOG (FACES 11–20)
// ============================================================================

export const FACES_BATCH_2: readonly DetailedFaceDef[] = [
  {
    id: 111,
    name: 'Kawaii Shiny Oval Eyes',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'happy',
    patternId: 'kawaii_oval',
    accent: '#ff9cb5',
    secondary: '#99d6ff',
  },
  {
    id: 112,
    name: 'Giant Googly Eyes',
    rarity: 'rare',
    unlockLevel: 4,
    kind: 'dots',
    patternId: 'googly_eyes',
    accent: '#ffffff',
    secondary: '#18181f',
  },
  {
    id: 113,
    name: 'Hyper-Realistic Face',
    rarity: 'epic',
    unlockLevel: 12,
    kind: 'fierce',
    patternId: 'hyper_realistic',
    accent: '#c96f73',
    secondary: '#527a96',
  },
  {
    id: 114,
    name: 'Upside-Down Face',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'dots',
    patternId: 'upside_down',
    accent: '#f094a8',
  },
  {
    id: 115,
    name: 'Derpy Cross-Eyed',
    rarity: 'common',
    unlockLevel: 3,
    kind: 'wink',
    patternId: 'derpy_cross',
    accent: '#ff708d',
    secondary: '#ffffff',
  },
  {
    id: 116,
    name: 'Buffering Spinner Eyes',
    rarity: 'epic',
    unlockLevel: 10,
    kind: 'visor',
    patternId: 'buffering_eyes',
    accent: '#4de3ff',
    secondary: '#95a3b8',
  },
  {
    id: 117,
    name: 'Completely Blank',
    rarity: 'common',
    unlockLevel: 1,
    kind: 'blank',
    patternId: 'completely_blank',
    accent: '#e5e0d8',
  },
  {
    id: 118,
    name: 'Badly Drawn Sharpie',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'dots',
    patternId: 'sharpie_smiley',
    accent: '#1a1a21',
  },
  {
    id: 119,
    name: 'Mismatched Cartoon Eyes',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'dots',
    patternId: 'mismatched_eyes',
    accent: '#ffffff',
    secondary: '#ff8da1',
  },
  {
    id: 120,
    name: 'Screaming "O" Mouth',
    rarity: 'rare',
    unlockLevel: 7,
    kind: 'fierce',
    patternId: 'screaming_o',
    accent: '#d9485e',
    secondary: '#ff8ea1',
  },
];

// ============================================================================
// BATCH 2 RENDERERS (FACES 11–20)
// ============================================================================

// 11. Big shiny kawaii oval eyes
registerFaceRenderer('kawaii_oval', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    const tint = face.secondary ?? '#99d6ff';
    drawBlushOvals(ctx, isSide, face.accent, 2.5, 1.9, 0.95, 0.72);

    const drawKawaiiEye = (ex: number): void => {
      // Tall glossy black oval
      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.ellipse(ex, -0.6, 2.05, 2.75, 0, 0, Math.PI * 2);
      ctx.fill();

      // Soft pastel lower-iris glow
      ctx.fillStyle = tint;
      ctx.beginPath();
      ctx.ellipse(ex, 0.95, 1.35, 0.85, 0, 0, Math.PI * 2);
      ctx.fill();

      // Big upper-left + small lower-right catchlights
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex - 0.65, -1.6, 0.85, 1.05, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + 0.75, 0.85, 0.42, 0, Math.PI * 2);
      ctx.fill();

      // Tiny outer eyelash flick
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.75;
      ctx.lineCap = 'round';
      const lashDir = ex < 0 ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(ex + lashDir * 1.85, -1.7);
      ctx.lineTo(ex + lashDir * 2.55, -2.25);
      ctx.stroke();
    };

    if (isSide) {
      drawKawaiiEye(0.8);
    } else {
      drawKawaiiEye(-3.7);
      drawKawaiiEye(3.7);
    }

    // Sweet tiny upturned smile
    const mx = isSide ? 1.5 : 0;
    ctx.strokeStyle = o;
    ctx.lineWidth = 0.95;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(mx, 2.1, 1.35, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  });
});

// 12. Giant jiggling googly eyes (deterministic wobble tied to animation frame)
registerFaceRenderer('googly_eyes', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    const pupilColor = face.secondary ?? '#18181f';
    const f = skeleton.frame;
    // Deterministic jiggle offsets per frame
    const jxL = Math.cos(f * 1.7) * 0.95;
    const jyL = Math.sin(f * 2.3) * 0.95;
    const jxR = Math.sin(f * 1.9 + 1.1) * 0.95;
    const jyR = Math.cos(f * 2.1 + 0.6) * 0.95;

    const drawGoogly = (ex: number, r: number, px: number, py: number): void => {
      // Plastic white dome
      ctx.fillStyle = face.accent;
      ctx.strokeStyle = o;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.arc(ex, -0.7, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner plastic rim shadow
      ctx.strokeStyle = 'rgba(43, 39, 46, 0.16)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(ex, -0.7, r - 0.65, 0, Math.PI * 2);
      ctx.stroke();

      // Loose rattling black pupil
      ctx.fillStyle = pupilColor;
      ctx.beginPath();
      ctx.arc(ex + px, -0.7 + py, r * 0.44, 0, Math.PI * 2);
      ctx.fill();

      // Glossy dome highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.ellipse(ex - r * 0.35, -0.7 - r * 0.35, 0.95, 0.55, -0.5, 0, Math.PI * 2);
      ctx.fill();
    };

    if (isSide) {
      drawGoogly(1.0, 3.0, jxL + 0.5, jyL);
    } else {
      drawGoogly(-3.7, 3.1, jxL, jyL);
      drawGoogly(3.7, 2.9, jxR, jyR);
    }

    // Blankly amused tiny flat mouth
    const mx = isSide ? 1.5 : 0;
    ctx.strokeStyle = o;
    ctx.lineWidth = 0.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mx - 1.4, 3.3);
    ctx.lineTo(mx + 1.4, 3.3);
    ctx.stroke();
  });
});

// 13. Hyper-realistic human eyes & lips (uncanny almond eyes, nose bridge, full lips)
registerFaceRenderer('hyper_realistic', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    const irisColor = face.secondary ?? '#527a96';

    const drawAlmondEye = (ex: number): void => {
      // Sculpted eyebrow
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 2.3, -2.9);
      ctx.quadraticCurveTo(ex, -3.6, ex + 2.3, -2.7);
      ctx.stroke();

      // Upper eyelid crease
      ctx.strokeStyle = 'rgba(43, 39, 46, 0.42)';
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.moveTo(ex - 2.1, -1.7);
      ctx.quadraticCurveTo(ex, -2.6, ex + 2.1, -1.7);
      ctx.stroke();

      // Almond sclera
      ctx.beginPath();
      ctx.moveTo(ex - 2.3, -0.8);
      ctx.quadraticCurveTo(ex, -2.25, ex + 2.3, -0.8);
      ctx.quadraticCurveTo(ex, 0.55, ex - 2.3, -0.8);
      ctx.closePath();
      ctx.fillStyle = '#faf8f5';
      ctx.fill();

      // Iris + pupil clipped inside almond
      ctx.save();
      ctx.clip();
      ctx.fillStyle = irisColor;
      ctx.beginPath();
      ctx.arc(ex, -0.85, 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.arc(ex, -0.85, 0.58, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 0.35, -1.15, 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Crisp lashline outline
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.75;
      ctx.stroke();
    };

    if (isSide) {
      drawAlmondEye(0.5);
    } else {
      drawAlmondEye(-3.7);
      drawAlmondEye(3.7);

      // Subtle sculpted nose bridge & nostrils
      ctx.strokeStyle = 'rgba(43, 39, 46, 0.45)';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(-0.3, -0.2);
      ctx.lineTo(-0.5, 1.4);
      ctx.quadraticCurveTo(0, 1.85, 0.5, 1.4);
      ctx.stroke();
    }

    // Full Cupid's-bow lips
    const mx = isSide ? 1.5 : 0;
    const ly = 3.2;
    ctx.fillStyle = face.accent;
    ctx.strokeStyle = o;
    ctx.lineWidth = 0.65;
    // Upper lip
    ctx.beginPath();
    ctx.moveTo(mx - 2.5, ly);
    ctx.quadraticCurveTo(mx - 1.1, ly - 1.05, mx, ly - 0.45);
    ctx.quadraticCurveTo(mx + 1.1, ly - 1.05, mx + 2.5, ly);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Lower lip
    ctx.beginPath();
    ctx.moveTo(mx - 2.3, ly);
    ctx.quadraticCurveTo(mx, ly + 1.55, mx + 2.3, ly);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Lip gloss highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath();
    ctx.ellipse(mx, ly + 0.55, 0.9, 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
  });
});

// 14. Upside-down face
registerFaceRenderer('upside_down', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    ctx.save();
    ctx.rotate(Math.PI);
    ctx.translate(isSide ? -1.4 : 0, -0.6);

    drawBlushOvals(ctx, isSide, face.accent, 1.6, 1.7, 0.9, 0.65);

    ctx.fillStyle = o;
    if (isSide) {
      ctx.beginPath();
      ctx.ellipse(-0.4, -0.9, 1.25, 1.65, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(-3.6, -0.9, 1.3, 1.7, 0, 0, Math.PI * 2);
      ctx.ellipse(3.6, -0.9, 1.3, 1.7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Smile (now sitting on the forehead!)
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.05;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(isSide ? -0.8 : 0, 1.4, 2.0, 0.16 * Math.PI, 0.84 * Math.PI);
    ctx.stroke();

    ctx.restore();
  });
});

// 15. Derpy cross-eyed with tongue out
registerFaceRenderer('derpy_cross', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;

    const drawCrossEye = (ex: number, ey: number, px: number, py: number): void => {
      ctx.fillStyle = face.secondary ?? '#ffffff';
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.arc(ex, ey, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.arc(ex + px, ey + py, 0.85, 0, Math.PI * 2);
      ctx.fill();
    };

    if (isSide) {
      drawCrossEye(0.7, -0.8, 0.95, 0.35);
    } else {
      // Pupils drifted awkwardly inward & slightly off-level
      drawCrossEye(-3.6, -1.0, 0.95, 0.35);
      drawCrossEye(3.6, -0.4, -0.95, -0.25);
    }

    // Wobbly derp mouth + floppy side tongue
    const mx = isSide ? 1.4 : 0;
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mx - 2.4, 2.1);
    ctx.quadraticCurveTo(mx - 0.8, 2.9, mx + 0.6, 2.0);
    ctx.quadraticCurveTo(mx + 1.7, 1.5, mx + 2.4, 2.3);
    ctx.stroke();

    ctx.fillStyle = face.accent;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(mx + 0.1, 2.2);
    ctx.quadraticCurveTo(mx + 0.2, 5.2, mx + 1.5, 5.0);
    ctx.quadraticCurveTo(mx + 2.6, 4.7, mx + 2.1, 2.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });
});

// 16. Loading / buffering spinner eyes
registerFaceRenderer('buffering_eyes', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    const track = face.secondary ?? '#95a3b8';
    const spin = skeleton.frame * 0.785; // 45 deg per frame

    const drawSpinner = (ex: number): void => {
      // Dark recessed socket
      ctx.fillStyle = '#1e2430';
      ctx.beginPath();
      ctx.arc(ex, -0.7, 2.25, 0, Math.PI * 2);
      ctx.fill();

      // Muted ring track
      ctx.strokeStyle = track;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.arc(ex, -0.7, 1.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Active glowing cyan loading arc
      ctx.strokeStyle = face.accent;
      ctx.lineWidth = 1.05;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex, -0.7, 1.45, spin, spin + Math.PI * 1.15);
      ctx.stroke();
    };

    if (isSide) {
      drawSpinner(0.8);
    } else {
      drawSpinner(-3.7);
      drawSpinner(3.7);
    }

    // Minimalist "..." buffering dots mouth
    const mx = isSide ? 1.5 : 0;
    ctx.fillStyle = o;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.arc(mx + i * 1.5, 2.6, 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  });
});

// 17. Completely blank (no face at all)
registerFaceRenderer('completely_blank', () => {
  // Intentionally empty — pure mannequin canvas
});

// 18. Badly drawn Sharpie smiley
registerFaceRenderer('sharpie_smiley', (ctx, skeleton, face, _palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    ctx.strokeStyle = face.accent;
    ctx.fillStyle = face.accent;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Lumpy, uneven marker-ink eyes
    if (isSide) {
      ctx.beginPath();
      ctx.ellipse(0.9, -1.2, 1.05, 1.45, 0.25, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(-3.9, -1.4, 1.0, 1.4, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(3.2, -0.5, 1.35, 1.1, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crooked, lopsided Sharpie grin with slight bleed overlap
    const mx = isSide ? 1.2 : 0;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(mx - 3.6, 1.4);
    ctx.quadraticCurveTo(mx - 0.8, 3.8, mx + 3.4, 0.7);
    ctx.stroke();

    // Jagged marker cheek ticks
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(mx - 4.0, 0.9);
    ctx.lineTo(mx - 3.2, 2.0);
    ctx.moveTo(mx + 3.0, 0.1);
    ctx.lineTo(mx + 3.9, 1.3);
    ctx.stroke();
  });
});

// 19. Mismatched cartoon eyes (one huge, one tiny)
registerFaceRenderer('mismatched_eyes', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    drawBlushOvals(ctx, isSide, face.secondary ?? '#ff8da1', 2.4, 1.5, 0.8, 0.45);

    if (isSide) {
      // Huge bug-eye in side view
      ctx.fillStyle = face.accent;
      ctx.strokeStyle = o;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.arc(0.9, -0.8, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.arc(1.7, -0.8, 1.05, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Left eye: HUGE shocked cartoon eye
      ctx.fillStyle = face.accent;
      ctx.strokeStyle = o;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.arc(-3.6, -0.9, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.arc(-3.2, -0.9, 1.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-3.6, -1.35, 0.35, 0, Math.PI * 2);
      ctx.fill();

      // Right eye: TINY twitchy pin-dot eye
      ctx.fillStyle = face.accent;
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.arc(4.0, -0.4, 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.arc(4.0, -0.4, 0.48, 0, Math.PI * 2);
      ctx.fill();
    }

    // Awkward zigzag smile
    const mx = isSide ? 1.4 : 0;
    ctx.strokeStyle = o;
    ctx.lineWidth = 0.95;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mx - 2.0, 2.7);
    ctx.lineTo(mx - 0.6, 2.3);
    ctx.lineTo(mx + 0.7, 2.9);
    ctx.lineTo(mx + 2.1, 2.2);
    ctx.stroke();
  });
});

// 20. Wide-open screaming "O" mouth
registerFaceRenderer('screaming_o', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;

    // Wide panicked eyes with tiny pinprick pupils
    const drawPanicEye = (ex: number): void => {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(ex, -2.0, 1.75, 2.05, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.arc(ex, -2.0, 0.55, 0, Math.PI * 2);
      ctx.fill();
    };

    if (isSide) {
      drawPanicEye(0.8);
    } else {
      drawPanicEye(-3.7);
      drawPanicEye(3.7);
    }

    // Giant oval screaming "O" mouth with uvula/tongue
    const mx = isSide ? 1.6 : 0;
    ctx.fillStyle = '#4a1421';
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.ellipse(mx, 2.5, isSide ? 2.1 : 2.8, 3.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner tongue + top teeth rim
    ctx.save();
    ctx.clip();
    ctx.fillStyle = face.secondary ?? '#ff8ea1';
    ctx.beginPath();
    ctx.ellipse(mx, 4.7, 2.1, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mx - 2.6, -0.7, 5.2, 1.15);
    ctx.restore();

    // Re-stroke mouth rim cleanly
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.ellipse(mx, 2.5, isSide ? 2.1 : 2.8, 3.15, 0, 0, Math.PI * 2);
    ctx.stroke();
  });
});
