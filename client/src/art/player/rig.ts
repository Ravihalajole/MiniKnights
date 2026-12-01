/**
 * Sprite rig for the pixel-art player characters.
 *
 * Everything is authored on a 32×32 pixel grid — centre x=16, feet on y=31 —
 * and every primitive fills whole pixels, so a frame is a true sprite: hard
 * edges, flat colours and no anti-aliasing. A pose yields the joints for one
 * frame; the outfits only draw shapes and never care about animation timing.
 */
import type { Palette } from './types';
import type { Dir, Pose } from './pose';
import { disc, dot, oval, px, rect, type Px } from './pixels';

export { px, type Px };

export const GRID = 32;
export const CX = 16;
/** Feet sole line: boots occupy the last row of the grid. */
export const GROUND = 30;

export interface Bone {
  a: Px;
  b: Px;
  c: Px;
}

export interface Skeleton {
  dir: Dir;
  side: boolean;
  back: boolean;
  cx: number;
  bob: number;
  lean: number;
  cape: number;
  head: Px;
  headR: number;
  neck: Px;
  chest: Px;
  hip: Px;
  /** A = near/front arm and leg, B = far/back. */
  armA: Bone;
  armB: Bone;
  legA: Bone;
  legB: Bone;
}

const P = (x: number, y: number): Px => px(x, y);

/** Build the joints for one frame. */
export function buildSkeleton(pose: Pose, dir: Dir): Skeleton {
  const side = dir === 'side';
  const back = dir === 'up';
  const cx = CX + Math.round(pose.sway * 0.5);
  const bob = Math.round(pose.bob);
  const lean = Math.round(pose.lean);
  const headY = 8 + bob;
  const chestY = 17 + bob;
  const hipY = 22 + bob;

  if (side) {
    // Profile: the near leg leads with the stride and the far leg trails
    // behind it, so the two silhouettes never collapse into one column.
    const footA = P(cx + 1 + pose.legL * 3.6, GROUND - 1 - pose.liftL);
    const footB = P(cx - 1 + pose.legR * 3.6, GROUND - 1 - pose.liftR);
    const hipA = P(cx + 1, hipY);
    const hipB = P(cx - 1, hipY);
    // Knees bend forward, and a lifted foot pulls its knee up with it.
    const kneeA = P((hipA.x + footA.x) / 2 + 1, (hipA.y + footA.y) / 2 - pose.liftL * 0.35);
    const kneeB = P((hipB.x + footB.x) / 2, (hipB.y + footB.y) / 2 - pose.liftR * 0.35);
    const shA = P(cx + 2 + lean, chestY - 1);
    const shB = P(cx - 1 + lean, chestY - 1);
    const handA = P(shA.x + pose.armL * 3 + pose.reach * 4, 22 + bob - Math.abs(pose.armL) * 1.2);
    const handB = P(shB.x + pose.armR * 3 + pose.reach * 3, 21.5 + bob - Math.abs(pose.armR) * 1.2);
    return {
      dir,
      side,
      back,
      cx,
      bob,
      lean,
      cape: pose.cape,
      head: P(cx + 1 + lean, headY),
      headR: 4.2,
      neck: P(cx + lean * 0.5, chestY - 2),
      chest: P(cx + lean * 0.5, chestY),
      hip: P(cx, hipY),
      armA: { a: shA, b: P((shA.x + handA.x) / 2 + 1, (shA.y + handA.y) / 2), c: handA },
      armB: { a: shB, b: P((shB.x + handB.x) / 2, (shB.y + handB.y) / 2), c: handB },
      legA: { a: hipA, b: kneeA, c: footA },
      legB: { a: hipB, b: kneeB, c: footB },
    };
  }

  // Front and back: the stride lifts the foot and pushes it slightly under the
  // body, which reads as depth without breaking the symmetrical silhouette.
  const footA = P(cx - 2.5 + pose.legL * 1.3, GROUND - 1 - pose.liftL);
  const footB = P(cx + 2.5 + pose.legR * 1.3, GROUND - 1 - pose.liftR);
  const hipA = P(cx - 2, hipY);
  const hipB = P(cx + 2, hipY);
  const kneeA = P(hipA.x - 0.5 - pose.legL * 0.4, (hipA.y + footA.y) / 2);
  const kneeB = P(hipB.x + 0.5 - pose.legR * 0.4, (hipB.y + footB.y) / 2);
  const shA = P(cx - 6, chestY - 1);
  const shB = P(cx + 6, chestY - 1);
  const handA = P(cx - 7 - pose.armL * 0.6, 21 + bob - pose.armL * 2);
  const handB = P(cx + 7 - pose.armR * 0.6, 21 + bob - pose.armR * 2);
  return {
    dir,
    side,
    back,
    cx,
    bob,
    lean: 0,
    cape: pose.cape,
    head: P(cx, headY),
    headR: 4.2,
    neck: P(cx, chestY - 2),
    chest: P(cx, chestY),
    hip: P(cx, hipY),
    armA: { a: shA, b: P((shA.x + handA.x) / 2 - 1, (shA.y + handA.y) / 2), c: handA },
    armB: { a: shB, b: P((shB.x + handB.x) / 2 + 1, (shB.y + handB.y) / 2), c: handB },
    legA: { a: hipA, b: kneeA, c: footA },
    legB: { a: hipB, b: kneeB, c: footB },
  };
}

/* ------------------------------------------------------------------ */
/* Shared head parts                                                   */
/* ------------------------------------------------------------------ */

/** Skinned face: rounded head, a shadow down the far cheek, a lit brow. */
export function skull(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const { head: h } = f;
  oval(ctx, h.x, h.y, f.headR + 0.6, f.headR, pal.skin);
  rect(ctx, h.x + 3, h.y - 2, 1, 6, pal.skinDark);
  rect(ctx, h.x + 1, h.y + 3, 2, 1, pal.skinDark);
  rect(ctx, h.x - 4, h.y - 3, 3, 1, pal.skinLight);
  // Jaw narrows at the chin.
  rect(ctx, h.x - 4, h.y + 4, 2, 1, pal.skinDark);
  rect(ctx, h.x + 2, h.y + 4, 2, 1, pal.skinDark);
}

/** Two dark eyes, with a glowing iris for enchanted characters. */
export function eyes(ctx: CanvasRenderingContext2D, f: Skeleton, ink: number, glow?: number): void {
  const { head: h } = f;
  const draw = (x: number, y: number): void => {
    rect(ctx, x, y, 2, 2, ink);
    if (glow !== undefined) dot(ctx, x, y, glow);
  };
  if (f.back) return;
  if (f.side) {
    draw(h.x + 3, h.y - 1);
    return;
  }
  draw(h.x - 3, h.y - 1);
  draw(h.x + 1, h.y - 1);
}

/** Hair: a fringe on the flat views, a full cap from behind. */
export function hair(
  ctx: CanvasRenderingContext2D,
  f: Skeleton,
  color: number,
  dark: number,
  style: 'short' | 'long' | 'wild' = 'short',
): void {
  const { head: h } = f;
  if (f.back) {
    oval(ctx, h.x, h.y, f.headR + 0.8, f.headR + 0.4, color);
    rect(ctx, h.x - 3, h.y + 2, 6, 4, color);
    rect(ctx, h.x - 4, h.y - 1, 1, 5, dark);
    rect(ctx, h.x + 3, h.y - 1, 1, 5, dark);
    return;
  }
  if (f.side) {
    rect(ctx, h.x - 5, h.y - 4, 5, 3, color);
    rect(ctx, h.x - 6, h.y - 1, 2, 3, color);
    rect(ctx, h.x - 6, h.y, 1, 2, dark);
    if (style === 'long') rect(ctx, h.x - 7, h.y + 1, 2, 6, color);
    return;
  }
  rect(ctx, h.x - 5, h.y - 5, 10, 2, color);
  rect(ctx, h.x - 5, h.y - 3, 2, 2, color);
  rect(ctx, h.x + 3, h.y - 3, 2, 2, color);
  rect(ctx, h.x - 3, h.y - 4, 3, 1, dark);
  if (style === 'long') {
    rect(ctx, h.x - 6, h.y - 2, 2, 7, color);
    rect(ctx, h.x + 4, h.y - 2, 2, 7, color);
  } else if (style === 'wild') {
    rect(ctx, h.x - 6, h.y - 4, 2, 2, color);
    rect(ctx, h.x + 4, h.y - 4, 2, 2, color);
  }
}

/**
 * Boot facing with the stride: in profile the toe points forward, flat views
 * keep a chunky square boot. `facing` is +1 for a side view looking right.
 */
export function boot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  leather: number,
  dark: number,
  side: boolean,
): void {
  const bx = Math.round(x);
  const by = Math.round(y);
  // `y` is the ankle joint; the boot swallows it and the sole lands on the
  // ground line one row below, leaving the last row for the outline.
  rect(ctx, bx - 2, by - 2, 4, 3, leather);
  rect(ctx, bx - 2, by - 2, 1, 2, dark);
  rect(ctx, bx - 2, by + 1, 4, 1, dark);
  if (side) {
    rect(ctx, bx + 2, by - 1, 1, 2, leather);
    rect(ctx, bx + 2, by + 1, 1, 1, dark);
  } else {
    rect(ctx, bx + 2, by - 1, 1, 2, dark);
  }
}

/** A flat hand: skin at the end of a sleeve. */
export function hand(ctx: CanvasRenderingContext2D, x: number, y: number, skin: number, dark: number): void {
  rect(ctx, x - 1, y - 1, 3, 3, skin);
  rect(ctx, x - 1, y + 1, 3, 1, dark);
}

export { disc, dot, oval, rect };
