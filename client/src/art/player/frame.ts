/**
 * Composes one player frame: class outfit + cosmetic pattern + head + headgear.
 * Pure canvas code with no Phaser import, so it can be rendered by the art
 * preview tool outside the game.
 */
import { lighten } from '../palette';
import { drawEngineerBody, drawEngineerHead } from './engineer';
import { drawHeadgear } from './hats';
import { drawKnightBody, drawKnightHead } from './knight';
import { buildSkeleton, ell, poly, pt, rr, seg, type Skeleton } from './rig';
import { poseFor } from './pose';
import type { AnimState, Dir } from './pose';
import { drawRogueBody, drawRogueHead } from './rogue';
import { drawWizardBody, drawWizardHead } from './wizard';
import type { Look, Palette } from './types';

function drawPattern(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette, look: Look): void {
  if (look.pattern === 0) return;
  const { chest, hip } = f;
  if (look.pattern === 1) {
    // A sash worn across the chest — a garment detail, not a recolour.
    const x0 = chest.x - (f.side ? 6.6 : 8);
    const x1 = chest.x + (f.side ? 6.2 : 8);
    poly(
      ctx,
      [pt(x0, chest.y + 1.2), pt(x1, chest.y + 5.4), pt(x1, chest.y + 8.4), pt(x0, chest.y + 4.2)],
      pal.clothLight,
      0.9,
    );
    seg(ctx, [pt(x0, chest.y + 1.4), pt(x1, chest.y + 5.6)], 0.7, pal.clothDark, 0.7);
    seg(ctx, [pt(x0, chest.y + 4), pt(x1, chest.y + 8.2)], 0.7, pal.clothDark, 0.7);
    ell(ctx, chest.x + 2.4, chest.y + 4.6, 1.4, 1.4, pal.trim, 0.95);
    return;
  }
  if (look.pattern === 2) {
    // Bandolier with three rounds.
    seg(ctx, [pt(chest.x - 5, chest.y - 0.4), pt(hip.x + 5, hip.y - 3.4)], 2.2, pal.leatherDark);
    for (let i = 0; i < 3; i++) {
      const t = 0.28 + i * 0.22;
      ell(ctx, chest.x - 5 + t * 10, chest.y - 0.4 + t * (hip.y - chest.y - 2.2), 1.1, 1.1, pal.trim, 0.95);
    }
    return;
  }
  // Glowing sigil stitched onto the chest.
  const c = lighten(pal.classColor, 0.25);
  ell(ctx, chest.x, chest.y + 5.4, 3.6, 3.6, c, 0.16);
  ell(ctx, chest.x, chest.y + 5.4, 2.2, 2.2, c, 0.75);
  ell(ctx, chest.x, chest.y + 5.4, 1, 1, pal.glow, 1);
  seg(ctx, [pt(chest.x - 5, chest.y + 5.4), pt(chest.x + 5, chest.y + 5.4)], 0.6, c, 0.35);
  seg(ctx, [pt(chest.x, chest.y + 1.4), pt(chest.x, chest.y + 9.4)], 0.6, c, 0.35);
}

export interface FrameRequest {
  classId: 'knight' | 'wizard' | 'rogue' | 'engineer';
  dir: Dir;
  state: AnimState;
  frame: number;
  look: Look;
  palette: Palette;
}

/** Paints one frame in the 64×64 authoring space. */
export function drawPlayerFrame(ctx: CanvasRenderingContext2D, req: FrameRequest): void {
  const f = buildSkeleton(poseFor(req.state, req.frame), req.dir);
  const pal = req.palette;
  switch (req.classId) {
    case 'knight':
      drawKnightBody(ctx, f, pal);
      break;
    case 'wizard':
      drawWizardBody(ctx, f, pal);
      break;
    case 'rogue':
      drawRogueBody(ctx, f, pal);
      break;
    default:
      drawEngineerBody(ctx, f, pal);
      break;
  }
  drawPattern(ctx, f, pal, req.look);
  // Neck collar shadow keeps the head attached to the body.
  ell(ctx, f.neck.x, f.neck.y + 1.2, 4.2, 2.2, pal.clothDark, 0.35);
  switch (req.classId) {
    case 'knight':
      drawKnightHead(ctx, f, pal, req.look);
      break;
    case 'wizard':
      drawWizardHead(ctx, f, pal, req.look);
      break;
    case 'rogue':
      drawRogueHead(ctx, f, pal, req.look);
      break;
    default:
      drawEngineerHead(ctx, f, pal, req.look);
      break;
  }
  drawHeadgear(ctx, f, pal, req.look);
  // A soft top light ties every material to the same light source.
  ell(ctx, f.head.x - f.headR * 0.28, f.head.y - f.headR * 0.62, f.headR * 0.44, f.headR * 0.24, 0xffffff, 0.14);
  rr(ctx, f.chest.x - 7, f.chest.y - 2, 14, 1.4, 0.7, 0xffffff, 0.06);
}
