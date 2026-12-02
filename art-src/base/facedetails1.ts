// base/faceDetails.ts — Core Face Extension Architecture + Batch 1 (Faces 1–10)

import type { FaceDef } from './catalog';
import type { CharacterPalette } from './palette';
import type { Dir } from './pose';
import type { Skeleton } from './skeleton';

export interface DetailedFaceDef extends FaceDef {
  readonly patternId: string;
  readonly secondary?: string;
}

export type FaceRenderer = (
  ctx: CanvasRenderingContext2D,
  skeleton: Skeleton,
  face: DetailedFaceDef,
  palette: CharacterPalette,
  dir: Dir
) => void;

const FACE_RENDERERS = new Map<string, FaceRenderer>();

export function registerFaceRenderer(patternId: string, renderer: FaceRenderer): void {
  FACE_RENDERERS.set(patternId, renderer);
}

export function getFaceRenderer(patternId: string): FaceRenderer | undefined {
  return FACE_RENDERERS.get(patternId);
}

// ============================================================================
// SHARED DETERMINISTIC FACE HELPERS
// ============================================================================

export function withFaceTransform(
  ctx: CanvasRenderingContext2D,
  skeleton: Skeleton,
  dir: Dir,
  fn: (isSide: boolean) => void
): void {
  if (dir === 'up') {
    return;
  }
  const isSide = dir === 'side';
  ctx.save();
  ctx.translate(skeleton.headCenter.x, skeleton.headCenter.y);
  ctx.rotate(skeleton.headTilt);
  ctx.translate(isSide ? 4.2 : 0, 1.2);
  fn(isSide);
  ctx.restore();
}

export function drawBlushOvals(
  ctx: CanvasRenderingContext2D,
  isSide: boolean,
  color: string,
  y: number = 1.6,
  rx: number = 1.9,
  ry: number = 1.0,
  alpha: number = 0.72
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  if (isSide) {
    ctx.beginPath();
    ctx.ellipse(-1.4, y, rx * 0.9, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.ellipse(-5.5, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.ellipse(5.5, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawMiniHeart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  color: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 1.3);
  ctx.bezierCurveTo(-1.8, 0.2, -1.9, -1.3, -0.75, -1.3);
  ctx.bezierCurveTo(-0.2, -1.3, 0, -0.8, 0, -0.55);
  ctx.bezierCurveTo(0, -0.8, 0.2, -1.3, 0.75, -1.3);
  ctx.bezierCurveTo(1.9, -1.3, 1.8, 0.2, 0, 1.3);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function drawSparkleFour(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.quadraticCurveTo(0, 0, 0, r);
  ctx.quadraticCurveTo(0, 0, -r, 0);
  ctx.quadraticCurveTo(0, 0, 0, -r);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

// ============================================================================
// BATCH 1 CATALOG (FACES 1–10)
// ============================================================================

export const FACES_BATCH_1: readonly DetailedFaceDef[] = [
  {
    id: 101,
    name: 'Classic :3 Cat Smile',
    rarity: 'common',
    unlockLevel: 1,
    kind: 'dots',
    patternId: 'cat_smile',
    accent: '#f294a5',
  },
  {
    id: 102,
    name: 'Sparkling Starry Eyes',
    rarity: 'rare',
    unlockLevel: 4,
    kind: 'happy',
    patternId: 'anime_starry',
    accent: '#ffe26a',
    secondary: '#69c9ff',
  },
  {
    id: 103,
    name: 'Sleepy Snot Bubble',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'dots',
    patternId: 'sleepy_snot',
    accent: '#b8e8ff',
    secondary: '#e8a2b0',
  },
  {
    id: 104,
    name: 'Happy Closed-Eye (^‿^)',
    rarity: 'common',
    unlockLevel: 1,
    kind: 'happy',
    patternId: 'happy_closed',
    accent: '#f598a6',
  },
  {
    id: 105,
    name: 'Watery Puppy Eyes',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'dots',
    patternId: 'puppy_eyes',
    accent: '#8cd8ff',
    secondary: '#f29eb0',
  },
  {
    id: 106,
    name: 'Heart-Shaped Pupils',
    rarity: 'rare',
    unlockLevel: 6,
    kind: 'happy',
    patternId: 'heart_pupils',
    accent: '#ff4f7b',
    secondary: '#ffa8bf',
  },
  {
    id: 107,
    name: 'Button Eyes & Freckles',
    rarity: 'common',
    unlockLevel: 2,
    kind: 'dots',
    patternId: 'button_freckles',
    accent: '#c47b5a',
    secondary: '#f29ca8',
  },
  {
    id: 108,
    name: 'Shy Blushing (>.<)',
    rarity: 'common',
    unlockLevel: 3,
    kind: 'happy',
    patternId: 'shy_blush',
    accent: '#ff7d95',
  },
  {
    id: 109,
    name: 'Drooling Over Food',
    rarity: 'rare',
    unlockLevel: 7,
    kind: 'happy',
    patternId: 'drool_food',
    accent: '#8fe2ff',
    secondary: '#f58ca3',
  },
  {
    id: 110,
    name: 'Cheeky Tongue Wink',
    rarity: 'rare',
    unlockLevel: 5,
    kind: 'wink',
    patternId: 'tongue_wink',
    accent: '#ff738f',
    secondary: '#f59eb3',
  },
];

// ============================================================================
// BATCH 1 RENDERERS (FACES 1–10)
// ============================================================================

// 1. Classic :3 cat smile with blush
registerFaceRenderer('cat_smile', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    drawBlushOvals(ctx, isSide, face.accent, 1.8, 1.9, 1.0, 0.75);

    // Glossy round eyes with crisp white catchlights
    const drawEye = (ex: number): void => {
      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.ellipse(ex, -0.8, 1.35, 1.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 0.45, -1.35, 0.48, 0, Math.PI * 2);
      ctx.fill();
    };

    if (isSide) {
      drawEye(0.8);
    } else {
      drawEye(-3.6);
      drawEye(3.6);
    }

    // Classic ":3" double-curved cat mouth
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.05;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const mx = isSide ? 1.5 : 0;
    ctx.beginPath();
    ctx.moveTo(mx - 2.3, 1.8);
    ctx.quadraticCurveTo(mx - 1.15, 3.3, mx, 1.9);
    ctx.quadraticCurveTo(mx + 1.15, 3.3, mx + 2.3, 1.8);
    ctx.stroke();

    // Subtle blush hash lines
    ctx.strokeStyle = '#d9687c';
    ctx.lineWidth = 0.5;
    if (!isSide) {
      ctx.beginPath();
      ctx.moveTo(-6.2, 2.2);
      ctx.lineTo(-5.6, 1.3);
      ctx.moveTo(-5.2, 2.2);
      ctx.lineTo(-4.6, 1.3);
      ctx.moveTo(4.6, 2.2);
      ctx.lineTo(5.2, 1.3);
      ctx.moveTo(5.6, 2.2);
      ctx.lineTo(6.2, 1.3);
      ctx.stroke();
    }
  });
});

// 2. Sparkling anime starry eyes
registerFaceRenderer('anime_starry', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    const iris = face.secondary ?? '#69c9ff';
    drawBlushOvals(ctx, isSide, '#f7a1b3', 2.4, 1.7, 0.85, 0.6);

    const drawStarEye = (ex: number): void => {
      // Deep outer eye oval
      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.ellipse(ex, -0.7, 2.1, 2.55, 0, 0, Math.PI * 2);
      ctx.fill();

      // Bright lower iris crescent
      ctx.fillStyle = iris;
      ctx.beginPath();
      ctx.ellipse(ex, 0.35, 1.45, 1.1, 0, 0, Math.PI * 2);
      ctx.fill();

      // Golden 4-point anime star sparkle inside eye
      drawSparkleFour(ctx, ex, -0.8, 1.55, face.accent);

      // Crisp upper-left and lower-right white catchlights
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 0.8, -1.7, 0.55, 0, Math.PI * 2);
      ctx.arc(ex + 0.75, 0.75, 0.35, 0, Math.PI * 2);
      ctx.fill();
    };

    if (isSide) {
      drawStarEye(0.7);
    } else {
      drawStarEye(-3.7);
      drawStarEye(3.7);
    }

    // Delighted open "D" smile
    const mx = isSide ? 1.5 : 0;
    ctx.fillStyle = '#eb6e85';
    ctx.strokeStyle = o;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(mx - 1.6, 2.1);
    ctx.lineTo(mx + 1.6, 2.1);
    ctx.quadraticCurveTo(mx, 4.3, mx - 1.6, 2.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });
});

// 3. Sleepy droopy eyes with a tiny snot bubble
registerFaceRenderer('sleepy_snot', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    drawBlushOvals(ctx, isSide, face.secondary ?? '#e8a2b0', 2.0, 1.6, 0.8, 0.45);

    const drawDroopyEye = (ex: number, tilt: number): void => {
      // Heavy drooping eyelid line
      ctx.strokeStyle = o;
      ctx.lineWidth = 1.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 1.8, -1.1 - tilt);
      ctx.quadraticCurveTo(ex, -0.4, ex + 1.8, -1.1 + tilt);
      ctx.stroke();

      // Half-lidded sleepy pupil peeking underneath
      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.arc(ex, -0.2, 0.9, 0, Math.PI);
      ctx.fill();

      // Faint tired under-eye bag
      ctx.strokeStyle = 'rgba(70, 58, 74, 0.35)';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.arc(ex, 0.4, 1.4, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    };

    if (isSide) {
      drawDroopyEye(0.8, 0.25);
    } else {
      drawDroopyEye(-3.6, -0.3);
      drawDroopyEye(3.6, 0.3);
    }

    // Small open "o" sleepy mouth
    const mx = isSide ? 1.4 : 0;
    ctx.fillStyle = o;
    ctx.beginPath();
    ctx.ellipse(mx, 2.5, 0.95, 1.15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Translucent snot bubble expanding slightly with idle/walk frame
    const pulse = (skeleton.frame % 2 === 0 ? 0 : 0.32);
    const bx = isSide ? 3.2 : 1.9;
    const by = 1.3;
    const br = 2.05 + pulse;
    ctx.save();
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fillStyle = face.accent;
    ctx.globalAlpha = 0.72;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#5c9ec4';
    ctx.lineWidth = 0.75;
    ctx.stroke();
    // Bubble specular highlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(bx - br * 0.35, by - br * 0.35, br * 0.32, br * 0.2, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
});

// 4. Happy closed-eye smile (^‿^)
registerFaceRenderer('happy_closed', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    drawBlushOvals(ctx, isSide, face.accent, 1.6, 2.1, 1.1, 0.78);

    ctx.strokeStyle = o;
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawCaretEye = (ex: number): void => {
      ctx.beginPath();
      ctx.moveTo(ex - 1.8, 0.1);
      ctx.quadraticCurveTo(ex, -2.5, ex + 1.8, 0.1);
      ctx.stroke();
    };

    if (isSide) {
      drawCaretEye(0.7);
    } else {
      drawCaretEye(-3.7);
      drawCaretEye(3.7);
    }

    // Wide cheerful crescent smile
    const mx = isSide ? 1.4 : 0;
    ctx.beginPath();
    ctx.arc(mx, 1.2, 2.3, 0.14 * Math.PI, 0.86 * Math.PI);
    ctx.stroke();
  });
});

// 5. Watery puppy-dog eyes
registerFaceRenderer('puppy_eyes', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    drawBlushOvals(ctx, isSide, face.secondary ?? '#f29eb0', 2.4, 1.7, 0.9, 0.65);

    const drawPuppyEye = (ex: number, browTilt: number): void => {
      // Worried upturned inner brow
      ctx.strokeStyle = o;
      ctx.lineWidth = 0.85;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 1.7, -3.4 - browTilt);
      ctx.lineTo(ex + 1.7, -3.4 + browTilt);
      ctx.stroke();

      // Huge glistening dark eye
      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.ellipse(ex, -0.5, 2.15, 2.45, 0, 0, Math.PI * 2);
      ctx.fill();

      // Shimmering aqua tear pool along bottom rim
      ctx.fillStyle = face.accent;
      ctx.beginPath();
      ctx.ellipse(ex, 1.25, 1.75, 0.85, 0, 0, Math.PI * 2);
      ctx.fill();

      // Oversized watery white specular reflections
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex - 0.75, -1.45, 0.85, 0.7, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + 0.8, 0.45, 0.45, 0, Math.PI * 2);
      ctx.arc(ex - 0.95, 0.95, 0.35, 0, Math.PI * 2);
      ctx.fill();
    };

    if (isSide) {
      drawPuppyEye(0.8, -0.45);
    } else {
      drawPuppyEye(-3.6, 0.55);
      drawPuppyEye(3.6, -0.55);
    }

    // Tiny quivering pout mouth
    const mx = isSide ? 1.5 : 0;
    ctx.strokeStyle = o;
    ctx.lineWidth = 0.95;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mx - 1.5, 3.0);
    ctx.quadraticCurveTo(mx, 2.1, mx + 1.5, 3.0);
    ctx.stroke();
  });
});

// 6. Heart-shaped pupils
registerFaceRenderer('heart_pupils', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    drawBlushOvals(ctx, isSide, face.secondary ?? '#ffa8bf', 2.2, 2.0, 1.0, 0.75);

    const drawHeartEye = (ex: number): void => {
      // Soft dark eye base
      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.ellipse(ex, -0.7, 2.0, 2.35, 0, 0, Math.PI * 2);
      ctx.fill();

      // Vivid pink heart pupil
      drawMiniHeart(ctx, ex, -0.55, 0.95, face.accent);

      // Tiny white highlight dot
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 0.7, -1.55, 0.48, 0, Math.PI * 2);
      ctx.fill();
    };

    if (isSide) {
      drawHeartEye(0.8);
    } else {
      drawHeartEye(-3.6);
      drawHeartEye(3.6);
    }

    // Infatuated wavy smile
    const mx = isSide ? 1.5 : 0;
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(mx, 1.8, 1.7, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();
  });
});

// 7. Tiny button eyes with freckles
registerFaceRenderer('button_freckles', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    drawBlushOvals(ctx, isSide, face.secondary ?? '#f29ca8', 1.4, 1.8, 0.9, 0.5);

    // Tiny coraline-style stitched button eyes
    const drawButtonEye = (ex: number): void => {
      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.arc(ex, -0.9, 1.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.moveTo(ex - 0.45, -1.35);
      ctx.lineTo(ex + 0.45, -0.45);
      ctx.moveTo(ex + 0.45, -1.35);
      ctx.lineTo(ex - 0.45, -0.45);
      ctx.stroke();
    };

    if (isSide) {
      drawButtonEye(0.8);
    } else {
      drawButtonEye(-3.8);
      drawButtonEye(3.8);
    }

    // Scattered warm freckles across nose bridge & cheeks
    ctx.fillStyle = face.accent;
    const freckles: readonly [number, number][] = isSide
      ? [
          [-0.6, 1.1],
          [-1.5, 1.6],
          [0.2, 1.7],
          [-0.8, 2.2],
        ]
      : [
          [-5.6, 1.1],
          [-4.6, 1.6],
          [-5.8, 2.0],
          [-1.2, 0.8],
          [0.0, 1.1],
          [1.2, 0.8],
          [4.6, 1.6],
          [5.6, 1.1],
          [5.8, 2.0],
        ];
    for (let i = 0; i < freckles.length; i += 1) {
      const [fx, fy] = freckles[i]!;
      ctx.beginPath();
      ctx.arc(fx, fy, 0.38, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sweet small smile
    const mx = isSide ? 1.5 : 0;
    ctx.strokeStyle = o;
    ctx.lineWidth = 0.95;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(mx, 1.8, 1.4, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  });
});

// 8. Shy blushing (>.<)
registerFaceRenderer('shy_blush', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    // Extra-vivid shy blush ovals + diagonal anime blush lines
    drawBlushOvals(ctx, isSide, face.accent, 1.5, 2.4, 1.25, 0.78);

    ctx.strokeStyle = '#d94865';
    ctx.lineWidth = 0.55;
    ctx.lineCap = 'round';
    if (isSide) {
      ctx.beginPath();
      ctx.moveTo(-2.2, 2.0);
      ctx.lineTo(-1.4, 1.0);
      ctx.moveTo(-1.2, 2.0);
      ctx.lineTo(-0.4, 1.0);
      ctx.stroke();
    } else {
      for (let side = -1; side <= 1; side += 2) {
        const bx = side * 5.4;
        ctx.beginPath();
        ctx.moveTo(bx - 1.1, 2.1);
        ctx.lineTo(bx - 0.3, 1.0);
        ctx.moveTo(bx - 0.1, 2.1);
        ctx.lineTo(bx + 0.7, 1.0);
        ctx.moveTo(bx + 0.9, 2.1);
        ctx.lineTo(bx + 1.7, 1.0);
        ctx.stroke();
      }
    }

    // Tightly squeezed ">" and "<" eyes
    ctx.strokeStyle = o;
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (isSide) {
      ctx.beginPath();
      ctx.moveTo(-0.6, -1.9);
      ctx.lineTo(1.8, -0.7);
      ctx.lineTo(-0.6, 0.5);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-5.2, -1.9);
      ctx.lineTo(-2.6, -0.7);
      ctx.lineTo(-5.2, 0.5);
      ctx.moveTo(5.2, -1.9);
      ctx.lineTo(2.6, -0.7);
      ctx.lineTo(5.2, 0.5);
      ctx.stroke();
    }

    // Small flustered squiggly mouth
    const mx = isSide ? 1.5 : 0;
    ctx.beginPath();
    ctx.moveTo(mx - 1.6, 2.3);
    ctx.quadraticCurveTo(mx - 0.8, 1.7, mx, 2.3);
    ctx.quadraticCurveTo(mx + 0.8, 2.9, mx + 1.6, 2.3);
    ctx.stroke();
  });
});

// 9. Drooling over food face
registerFaceRenderer('drool_food', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    drawBlushOvals(ctx, isSide, face.secondary ?? '#f58ca3', 1.8, 1.8, 0.95, 0.68);

    // Hungry sparkling wide-eyed gaze
    const drawEye = (ex: number): void => {
      ctx.fillStyle = o;
      ctx.beginPath();
      ctx.ellipse(ex, -0.9, 1.55, 1.85, 0, 0, Math.PI * 2);
      ctx.fill();
      drawSparkleFour(ctx, ex - 0.3, -1.25, 0.9, '#ffffff');
    };
    if (isSide) {
      drawEye(0.8);
    } else {
      drawEye(-3.6);
      drawEye(3.6);
    }

    // Wide open hungry mouth with pink tongue
    const mx = isSide ? 1.5 : 0;
    ctx.fillStyle = '#732638';
    ctx.strokeStyle = o;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(mx, 2.3, 2.2, 1.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ff7d95';
    ctx.beginPath();
    ctx.ellipse(mx, 3.0, 1.35, 0.75, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glossy cartoon drool stream dripping from corner of mouth
    const dx = mx + 1.55;
    ctx.fillStyle = face.accent;
    ctx.strokeStyle = '#4ea6c9';
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(dx - 0.5, 2.8);
    ctx.quadraticCurveTo(dx - 0.7, 5.4, dx, 6.2);
    ctx.quadraticCurveTo(dx + 0.9, 5.4, dx + 0.55, 2.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(dx - 0.1, 4.9, 0.32, 0, Math.PI * 2);
    ctx.fill();
  });
});

// 10. Cheeky tongue-out wink
registerFaceRenderer('tongue_wink', (ctx, skeleton, face, palette, dir) => {
  withFaceTransform(ctx, skeleton, dir, (isSide) => {
    const o = palette.outline;
    drawBlushOvals(ctx, isSide, face.secondary ?? '#f59eb3', 1.8, 1.8, 0.95, 0.7);

    ctx.strokeStyle = o;
    ctx.fillStyle = o;
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (isSide) {
      // Playful winking eye
      ctx.beginPath();
      ctx.moveTo(-0.5, -1.6);
      ctx.lineTo(1.9, -0.7);
      ctx.lineTo(-0.5, 0.2);
      ctx.stroke();
    } else {
      // Left eye open & glossy
      ctx.beginPath();
      ctx.ellipse(-3.6, -0.8, 1.4, 1.75, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-4.0, -1.35, 0.5, 0, Math.PI * 2);
      ctx.fill();

      // Right eye winking "<"
      ctx.beginPath();
      ctx.moveTo(5.1, -1.7);
      ctx.lineTo(2.4, -0.7);
      ctx.lineTo(5.1, 0.3);
      ctx.stroke();
    }

    // Cheeky grin with sticking-out pink tongue + center crease
    const mx = isSide ? 1.4 : 0;
    ctx.beginPath();
    ctx.moveTo(mx - 2.4, 1.8);
    ctx.quadraticCurveTo(mx, 3.0, mx + 2.4, 1.8);
    ctx.stroke();

    ctx.fillStyle = face.accent;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(mx - 0.6, 2.3);
    ctx.quadraticCurveTo(mx - 0.5, 5.0, mx + 0.9, 4.9);
    ctx.quadraticCurveTo(mx + 2.1, 4.7, mx + 1.8, 2.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#c44560';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(mx + 0.6, 2.4);
    ctx.lineTo(mx + 0.75, 4.0);
    ctx.stroke();
  });
});
