/**
 * Composes one player frame: class outfit + cosmetic pattern + head + headgear.
 * Pure canvas code with no Phaser import, so it can be rendered by the art
 * preview tool outside the game.
 */
import { drawKnightBitmap } from './bitmap';
import { shade } from './palette';
import { bar, dot, rect } from './pixels';
import { drawEngineerBody, drawEngineerHead } from './engineer';
import { drawHeadgear } from './hats';
import { buildSkeleton, type Skeleton } from './rig';
import { poseFor } from './pose';
import type { AnimState, Dir } from './pose';
import { drawRogueBody, drawRogueHead } from './rogue';
import { drawWizardBody, drawWizardHead } from './wizard';
import type { Look, Palette } from './types';

/**
 * A cosmetic garment painted over the suit: a diagonal sash, a bandolier or a
 * glowing sigil. Kept to whole pixels like the rest of the sprite.
 */
function drawPattern(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette, look: Look): void {
  if (look.pattern === 0) return;
  const x = f.chest.x;
  const top = f.chest.y - 2;
  const half = f.side ? 6 : 7;

  if (look.pattern === 1) {
    // Sash from the left shoulder to the right hip, with a dark under-edge.
    bar(ctx, x - half, top + 1, x + half, top + 8, 4, pal.clothDark);
    bar(ctx, x - half, top + 1, x + half, top + 8, 3, pal.clothLight);
    dot(ctx, x + half - 1, top + 8, pal.trim);
    return;
  }
  if (look.pattern === 2) {
    // Bandolier with three gold rounds.
    bar(ctx, x - half, top + 1, x + half - 1, top + 8, 3, pal.leatherDark);
    for (let i = 0; i < 3; i++) {
      dot(ctx, x - half + 2 + i * 4, top + 2 + i * 3, pal.trim);
    }
    return;
  }
  // Glowing sigil stitched onto the chest.
  const s = pal.glow;
  rect(ctx, x - 1, top + 2, 3, 6, s);
  rect(ctx, x - 3, top + 4, 7, 2, s);
  dot(ctx, x - 1, top + 4, pal.clothLight);
  dot(ctx, x + 3, top + 2, shade(s, 0.35));
  dot(ctx, x - 3, top + 7, shade(s, 0.35));
}

export interface FrameRequest {
  classId: 'knight' | 'wizard' | 'rogue' | 'engineer';
  dir: Dir;
  state: AnimState;
  frame: number;
  look: Look;
  palette: Palette;
  /**
   * Loaded plumed-knight sheet. Required for the knight; ignored by the
   * procedural classes.
   */
  bitmap?: CanvasImageSource;
  /** Baked eight-frame side walk strip, when it has been loaded. */
  sideBitmap?: CanvasImageSource;
}

/** Paints one frame in the 48×48 authoring space. */
export function drawPlayerFrame(ctx: CanvasRenderingContext2D, req: FrameRequest): void {
  const f = buildSkeleton(poseFor(req.state, req.frame), req.dir);
  const pal = req.palette;
  if (req.classId === 'knight') {
    if (!req.bitmap) throw new Error('[MK] knight bitmap sheet is not loaded');
    drawKnightBitmap(
      ctx,
      req.bitmap,
      req.sideBitmap,
      48,
      req.dir,
      req.state,
      req.frame,
      pal.cloth,
    );
    // The helm is part of the bitmap, so only a chest pattern goes on top.
    // Hats are not offered for the knight: the suit colour recolours the
    // whole armour instead.
    drawPattern(ctx, f, pal, req.look);
    return;
  }
  switch (req.classId) {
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
  // A short neck and collar keep the head attached to the shoulders.
  rect(ctx, f.neck.x - 1, f.chest.y - 4, 2, 4, pal.clothDark);
  rect(ctx, f.neck.x - 2, f.chest.y - 2, 4, 1, pal.clothDark);
  switch (req.classId) {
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
}
