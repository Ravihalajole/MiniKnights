/**
 * Sprite rig for the chubby pixel-art player characters.
 *
 * Everything is authored on a 48×48 pixel grid — centre x=24, boot sole on
 * y=44 — and every primitive fills whole pixels, so a frame is a true sprite:
 * hard edges, flat colours and no anti-aliasing. The figure is two heads tall
 * with a wide body and stubby limbs, which keeps the class silhouettes cute
 * and readable at 48 px on a phone.
 */
import { tint } from './palette';
import type { Palette } from './types';
import type { Dir, Pose } from './pose';
import { disc, dot, oval, px, rect, type Px } from './pixels';

export { px, type Px };

export const GRID = 48;
export const CX = 24;
/** Boot sole line: the boots fill up to this row, the outline sits below it. */
export const GROUND = 44;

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
  const cx = CX + Math.round(pose.sway * 0.6);
  const bob = Math.round(pose.bob);
  const lean = Math.round(pose.lean);
  const headY = 13 + bob;
  const chestY = 24 + bob;
  const hipY = 33 + bob;

  if (side) {
    // Profile: the near leg leads and the far leg trails. The feet keep a
    // three-pixel stand-off even at the passing pose, so the boots never merge.
    const footA = P(cx + 3 + pose.legL * 4, GROUND - 1 - pose.liftL);
    const footB = P(cx - 3 + pose.legR * 4, GROUND - 1 - pose.liftR);
    const hipA = P(cx + 1, hipY);
    const hipB = P(cx - 1, hipY);
    const kneeA = P((hipA.x + footA.x) / 2 + 1, (hipA.y + footA.y) / 2 - pose.liftL * 0.3);
    const kneeB = P((hipB.x + footB.x) / 2 + 1, (hipB.y + footB.y) / 2 - pose.liftR * 0.3);
    const shA = P(cx + 2 + lean, chestY - 2);
    const shB = P(cx - 2 + lean, chestY - 2);
    const handA = P(shA.x + pose.armL * 3 + pose.reach * 4, 31 + bob - Math.abs(pose.armL) * 1.5);
    const handB = P(shB.x + pose.armR * 3 + pose.reach * 3, 30 + bob - Math.abs(pose.armR) * 1.5);
    return {
      dir,
      side,
      back,
      cx,
      bob,
      lean,
      cape: pose.cape,
      head: P(cx + 1 + lean, headY),
      headR: 8,
      neck: P(cx + lean * 0.5, chestY - 3),
      chest: P(cx + lean * 0.5, chestY),
      hip: P(cx, hipY),
      armA: { a: shA, b: P((shA.x + handA.x) / 2 + 1, (shA.y + handA.y) / 2), c: handA },
      armB: { a: shB, b: P((shB.x + handB.x) / 2, (shB.y + handB.y) / 2), c: handB },
      legA: { a: hipA, b: kneeA, c: footA },
      legB: { a: hipB, b: kneeB, c: footB },
    };
  }

  // Front and back: the stride lifts the foot and tucks it slightly under the
  // body, which reads as depth without breaking the symmetric silhouette.
  const footA = P(cx - 5 + pose.legL * 2, GROUND - 1 - pose.liftL);
  const footB = P(cx + 5 + pose.legR * 2, GROUND - 1 - pose.liftR);
  const hipA = P(cx - 5, hipY);
  const hipB = P(cx + 5, hipY);
  const kneeA = P(hipA.x - 0.5 - pose.legL * 0.6, (hipA.y + footA.y) / 2);
  const kneeB = P(hipB.x + 0.5 - pose.legR * 0.6, (hipB.y + footB.y) / 2);
  const shA = P(cx - 8, chestY - 2);
  const shB = P(cx + 8, chestY - 2);
  const handA = P(cx - 11 - pose.armL * 0.8, 31 + bob - pose.armL * 2.5);
  const handB = P(cx + 11 - pose.armR * 0.8, 31 + bob - pose.armR * 2.5);
  return {
    dir,
    side,
    back,
    cx,
    bob,
    lean: 0,
    cape: pose.cape,
    head: P(cx, headY),
    headR: 8,
    neck: P(cx, chestY - 3),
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

/** Skinned face: a wide chubby head with a cheek shadow and a lit brow. */
export function skull(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const { head: h } = f;
  oval(ctx, h.x, h.y, 7.5, 7, pal.skin);
  oval(ctx, h.x, h.y + 1, 6.5, 6, pal.skin);
  // Cheeks and a soft jaw.
  oval(ctx, h.x - 5, h.y + 2, 2, 2, pal.skinLight);
  oval(ctx, h.x + 5, h.y + 2, 2, 2, pal.skinLight);
  rect(ctx, h.x + 4, h.y - 3, 2, 5, pal.skinDark);
  rect(ctx, h.x - 2, h.y + 5, 5, 1, pal.skinDark);
  rect(ctx, h.x - 4, h.y - 6, 4, 1, pal.skinLight);
}

/** Two big eyes with a white glint; the enchanted get a glowing iris. */
export function eyes(ctx: CanvasRenderingContext2D, f: Skeleton, ink: number, glow?: number): void {
  const { head: h } = f;
  if (f.back) return;
  const iris = glow ?? 0xf7faff;
  if (f.side) {
    rect(ctx, h.x + 2, h.y - 1, 3, 3, ink);
    rect(ctx, h.x + 3, h.y - 1, 2, 2, iris);
    dot(ctx, h.x + 4, h.y - 1, 0xffffff);
    return;
  }
  for (const s of [-1, 1]) {
    const x = h.x + (s < 0 ? -5 : 2);
    rect(ctx, x, h.y - 1, 3, 3, ink);
    rect(ctx, x + (s < 0 ? 0 : 1), h.y - 1, 2, 2, iris);
    dot(ctx, x + (s < 0 ? 0 : 2), h.y - 1, 0xffffff);
  }
}

/** Hair: a chunky fringe on the flat views, a full cap from behind. */
export function hair(
  ctx: CanvasRenderingContext2D,
  f: Skeleton,
  color: number,
  dark: number,
  style: 'short' | 'long' | 'wild' = 'short',
): void {
  const { head: h } = f;
  if (f.back) {
    oval(ctx, h.x, h.y - 1, 7.8, 7.2, color);
    rect(ctx, h.x - 6, h.y + 1, 12, 6, color);
    rect(ctx, h.x - 6, h.y - 2, 2, 7, dark);
    rect(ctx, h.x + 4, h.y - 2, 2, 7, dark);
    return;
  }
  if (f.side) {
    rect(ctx, h.x - 8, h.y - 5, 7, 4, color);
    rect(ctx, h.x - 9, h.y - 1, 4, 5, color);
    rect(ctx, h.x - 9, h.y, 2, 4, dark);
    rect(ctx, h.x - 7, h.y - 7, 4, 2, color);
    if (style === 'long') rect(ctx, h.x - 10, h.y + 2, 3, 8, color);
    return;
  }
  rect(ctx, h.x - 7, h.y - 7, 14, 3, color);
  rect(ctx, h.x - 7, h.y - 4, 3, 3, color);
  rect(ctx, h.x + 4, h.y - 4, 3, 3, color);
  rect(ctx, h.x - 4, h.y - 6, 5, 1, dark);
  if (style === 'long') {
    rect(ctx, h.x - 8, h.y - 3, 3, 11, color);
    rect(ctx, h.x + 5, h.y - 3, 3, 11, color);
  } else if (style === 'wild') {
    rect(ctx, h.x - 9, h.y - 5, 3, 3, color);
    rect(ctx, h.x + 6, h.y - 5, 3, 3, color);
  }
}

/**
 * Chunky boot: `y` is the sole row, `x` the ankle centre. In profile the toe
 * points forward; flat views splay the toes outward for a cuter stance.
 */
export function boot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  leather: number,
  dark: number,
  side: boolean,
  far = false,
): void {
  const bx = Math.round(x);
  const by = Math.round(y);
  const light = far ? leather : tint(leather, 0.25);
  rect(ctx, bx - 3, by - 3, 6, 4, leather);
  rect(ctx, bx - 3, by - 3, 5, 1, light);
  rect(ctx, bx - 3, by, 6, 1, dark);
  if (side) {
    rect(ctx, bx + 3, by - 2, 2, 2, leather);
    rect(ctx, bx + 4, by, 1, 1, dark);
    return;
  }
  const s = bx < CX ? -1 : 1;
  rect(ctx, bx + s * 2, by - 1, 2, 1, leather);
  rect(ctx, bx + s * 2, by, 2, 1, dark);
}

/** A chubby mitten at the end of an arm. */
export function hand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  skin: number,
  dark: number,
  light?: number,
): void {
  rect(ctx, x - 2, y - 2, 5, 5, skin);
  dot(ctx, x - 2, y - 2, light ?? skin);
  dot(ctx, x + 2, y + 2, dark);
  rect(ctx, x - 1, y + 2, 3, 1, dark);
}

export { disc, dot, oval, rect };
