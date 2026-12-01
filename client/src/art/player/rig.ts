/**
 * Character rig for the painted player art.
 *
 * Everything is authored on a 64×64 grid: the figure stands on a shared
 * baseline at y=58 and is centred at x=32. Direction-specific joints are
 * derived from the animation pose, so the outfits only have to draw shapes and
 * never care about animation timing. Shape primitives live in `shapes.ts` and
 * are re-exported here so outfits only need one import.
 */
import { css, darken, lighten } from '../palette';
import type { Dir, Pose } from './pose';
import { GROUND, CX, ell, limb, poly, pt, rr, seg, taper, type Pt, type Range } from './shapes';

export * from './shapes';

/* ------------------------------------------------------------------ */
/* Skeleton                                                           */
/* ------------------------------------------------------------------ */

export interface Skeleton {
  dir: Dir;
  side: boolean;
  back: boolean;
  cx: number;
  bob: number;
  lean: number;
  cape: number;
  head: Pt;
  headR: number;
  neck: Pt;
  chest: Pt;
  hip: Pt;
  /** A = left in front/back views, front leg/arm in side view. */
  legA: Range;
  legB: Range;
  armA: Range;
  armB: Range;
}

/**
 * Build the joint positions for one frame. Feet stay planted on the shared
 * ground line; the pelvis rises over the passing leg, which is what makes the
 * cycle read as a walk rather than a shuffle.
 */
export function buildSkeleton(pose: Pose, dir: Dir): Skeleton {
  const side = dir === 'side';
  const back = dir === 'up';
  const cx = CX + pose.sway * 0.45;
  const bob = pose.bob;
  const breathe = pose.breathe;
  const hipY = 41 + bob;
  const fwd = back ? -1 : 1;
  const chestY = 27 + bob - breathe * 0.5 + (side ? 0 : pose.lean * 0.3 * fwd);
  const shoulderY = 27.5 + bob - breathe * 0.4 + (side ? 0 : pose.lean * 0.26 * fwd);
  const headY = 14.5 + bob - breathe * 0.7 + (side ? 0 : pose.lean * 0.18 * fwd);
  const headX = cx + (side ? 2.6 + pose.lean * 0.7 : pose.sway * 0.25);
  const chestX = cx + (side ? 0.7 + pose.lean * 0.42 : 0);

  if (side) {
    const footA = pt(cx + 2.6 + pose.legL * 5.6, GROUND - pose.liftL);
    const footB = pt(cx - 3.4 - pose.legR * 5.6, GROUND - pose.liftR);
    const hipA = pt(cx + 1.2, hipY);
    const hipB = pt(cx - 2.2, hipY);
    const kneeA = pt((hipA.x + footA.x) / 2 + 1.7, (hipA.y + footA.y) / 2 - 1.2);
    const kneeB = pt((hipB.x + footB.x) / 2 - 0.8, (hipB.y + footB.y) / 2 - 0.8);
    const reach = pose.reach;
    const shA = pt(cx + 4.4 + pose.lean * 0.42 + pose.twist * 0.9, shoulderY + 1 - pose.twist * 0.4);
    const shB = pt(cx - 3.2 + pose.lean * 0.42 - pose.twist * 0.9, shoulderY + 1.4 + pose.twist * 0.4);
    // In profile the near arm hangs beside the hip, a touch forward of it, so
    // it never covers the face and never fuses with the legs.
    const handA = pt(cx + 7.2 + pose.armL * 2.2 + reach * 4.4, 40.2 + bob + pose.armL * 1.1 - reach * 1.4);
    const handB = pt(cx - 2.6 + pose.armR * 3 + reach * 3.6, 39.4 + bob - reach * 1.2);
    return {
      dir,
      side,
      back,
      cx,
      bob,
      lean: pose.lean,
      cape: pose.cape,
      head: pt(headX, headY),
      headR: 9.3,
      neck: pt(cx + 0.8, headY + 7.4),
      chest: pt(chestX, chestY),
      hip: pt(cx, hipY),
      legA: { a: hipA, b: kneeA, c: footA },
      legB: { a: hipB, b: kneeB, c: footB },
      armA: { a: shA, b: pt((shA.x + handA.x) / 2 + 2, (shA.y + handA.y) / 2 - 0.6), c: handA },
      armB: { a: shB, b: pt((shB.x + handB.x) / 2 - 1.6, (shB.y + handB.y) / 2), c: handB },
    };
  }

  const spread = side ? 4.6 : 5.4;
  const footA = pt(cx - spread - pose.legL * 0.9, GROUND - pose.liftL);
  const footB = pt(cx + spread + pose.legR * 0.9, GROUND - pose.liftR);
  const hipA = pt(cx - 4.6, hipY);
  const hipB = pt(cx + 4.6, hipY);
  const kneeA = pt((hipA.x + footA.x) / 2 - 0.7, (hipA.y + footA.y) / 2 - 0.5);
  const kneeB = pt((hipB.x + footB.x) / 2 + 0.7, (hipB.y + footB.y) / 2 - 0.5);
  const shA = pt(cx - 8.6 - pose.twist * 0.5, shoulderY + pose.twist * 0.5);
  const shB = pt(cx + 8.6 + pose.twist * 0.5, shoulderY - pose.twist * 0.5);
  const swing = back ? -1 : 1;
  const reach = pose.reach * 3.4 * swing;
  const handA = pt(cx - 9.8 - pose.armL * 0.8, 39 + bob + pose.armL * 3.2 * swing + reach);
  const handB = pt(cx + 9.8 - pose.armR * 0.8, 39 + bob + pose.armR * 3.2 * swing + reach);
  return {
    dir,
    side,
    back,
    cx,
    bob,
    lean: pose.lean,
    cape: pose.cape,
    head: pt(headX, headY),
    headR: 9.6,
    neck: pt(cx, headY + 7.6),
    chest: pt(chestX, chestY),
    hip: pt(cx, hipY),
    legA: { a: hipA, b: kneeA, c: footA },
    legB: { a: hipB, b: kneeB, c: footB },
    armA: { a: shA, b: pt((shA.x + handA.x) / 2 - 1.4, (shA.y + handA.y) / 2), c: handA },
    armB: { a: shB, b: pt((shB.x + handB.x) / 2 + 1.4, (shB.y + handB.y) / 2), c: handB },
  };
}

/* ------------------------------------------------------------------ */
/* Shared figure parts                                                */
/* ------------------------------------------------------------------ */

export function drawLeg(
  ctx: CanvasRenderingContext2D,
  leg: Range,
  width: number,
  color: number,
  rim: number,
  boot: number,
  bootTop = 5,
): void {
  limb(ctx, [leg.a, leg.b, leg.c], width, color, rim);
  // Boot: a rounded shoe that points along the walking direction.
  const dirX = Math.sign(leg.c.x - leg.a.x) || 0;
  rr(ctx, leg.c.x - 3.2 + (dirX > 0 ? 0.7 : -0.7), leg.c.y - bootTop / 2, 6.4, bootTop, 2.2, boot);
  ell(ctx, leg.c.x + (dirX > 0 ? 2.2 : -2.2), leg.c.y + bootTop / 2 - 0.6, 1.9, 1.1, darken(boot, 0.25));
}

export function drawArm(
  ctx: CanvasRenderingContext2D,
  arm: Range,
  width: number,
  sleeve: number,
  rim: number,
  hand: number,
  handR = 2.5,
): void {
  limb(ctx, [arm.a, arm.b, arm.c], width, sleeve, rim);
  ell(ctx, arm.c.x, arm.c.y, handR, handR, hand);
}

/** Head shape + ears, shared by every class before their face is added. */
export function drawSkull(
  ctx: CanvasRenderingContext2D,
  f: Skeleton,
  skin: number,
  skinDark: number,
  skinLight: number,
): void {
  const { head, headR } = f;
  // Neck and jaw shadow.
  rr(ctx, f.neck.x - 3.1, f.neck.y - 2.5, 6.2, 7, 2.4, skinDark);
  ell(ctx, head.x, head.y + 0.6, headR, headR * 0.98, skin);
  // Cheek light and jaw shade keep the head from reading as a flat disc.
  ell(ctx, head.x - headR * 0.32, head.y - headR * 0.24, headR * 0.62, headR * 0.5, skinLight, 0.4);
  ell(ctx, head.x, head.y + headR * 0.5, headR * 0.78, headR * 0.42, skinDark, 0.28);
  if (f.side) {
    ell(ctx, head.x - headR * 0.82, head.y + 0.8, 1.9, 2.6, skinDark, 0.9);
    ell(ctx, head.x - headR * 0.82, head.y + 0.8, 1.1, 1.7, skin, 0.8);
  } else {
    ell(ctx, head.x - headR, head.y + 0.9, 1.7, 2.5, skinDark, 0.9);
    ell(ctx, head.x + headR, head.y + 0.9, 1.7, 2.5, skinDark, 0.9);
  }
}

/** Two eyes, or one in profile. `glow` makes them read through a visor. */
export function drawEyes(
  ctx: CanvasRenderingContext2D,
  f: Skeleton,
  color: number,
  glow = 0,
  squint = 0,
): void {
  if (f.back) return;
  const { head } = f;
  const eyeY = head.y + 0.4;
  if (glow > 0) {
    ell(ctx, head.x - 3.2, eyeY, 3.3, 2.2, glow, 0.18);
    ell(ctx, head.x + 3.2, eyeY, 3.3, 2.2, glow, 0.18);
  }
  const h = 1.7 - squint * 0.7;
  if (f.side) {
    ell(ctx, head.x + 3.6, eyeY, 1.5, h, color);
    if (glow > 0) ell(ctx, head.x + 3.6, eyeY, 0.7, h * 0.6, glow);
    return;
  }
  ell(ctx, head.x - 3.1, eyeY, 1.5, h, color);
  ell(ctx, head.x + 3.1, eyeY, 1.5, h, color);
  if (glow > 0) {
    ell(ctx, head.x - 3.1, eyeY, 0.7, h * 0.6, glow);
    ell(ctx, head.x + 3.1, eyeY, 0.7, h * 0.6, glow);
  } else {
    ell(ctx, head.x - 3.5, eyeY - 0.6, 0.5, 0.5, 0xf7faff, 0.85);
    ell(ctx, head.x + 2.7, eyeY - 0.6, 0.5, 0.5, 0xf7faff, 0.85);
  }
}

/** Short hair / default scalp for a class that is not wearing a helmet. */
export function drawHair(
  ctx: CanvasRenderingContext2D,
  f: Skeleton,
  color: number,
  style: 'short' | 'long' | 'wild' | 'bun' = 'short',
): void {
  const { head, headR } = f;
  const dark = darken(color, 0.3);
  const lit = lighten(color, 0.18);
  if (f.back) {
    ell(ctx, head.x, head.y - 0.4, headR * 1.02, headR * 1.02, color);
    ell(ctx, head.x - 2, head.y - 2.5, headR * 0.5, headR * 0.4, lit, 0.35);
    if (style === 'long') {
      rr(ctx, head.x - headR, head.y + 2, headR * 2, headR * 1.1, 4, color);
      for (const dx of [-3.4, 0, 3.4]) {
        seg(ctx, [pt(head.x + dx, head.y - 2), pt(head.x + dx * 0.8, head.y + headR)], 0.7, dark, 0.45);
      }
    }
    if (style === 'bun') ell(ctx, head.x, head.y - headR * 0.9, 3.2, 3.2, color);
    return;
  }
  // Fringe cap.
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(head.x, head.y, headR * 1.02, headR * 1.02, 0, Math.PI, Math.PI * 2);
  ctx.fillStyle = css(color);
  ctx.fill();
  ctx.restore();
  if (style === 'wild') {
    poly(
      ctx,
      [
        pt(head.x - headR, head.y - 2),
        pt(head.x - headR - 1.6, head.y - 6),
        pt(head.x - headR + 2, head.y - 4.2),
        pt(head.x - 2, head.y - headR - 1.6),
        pt(head.x + 1.5, head.y - headR + 0.4),
        pt(head.x + headR + 1.4, head.y - 5),
        pt(head.x + headR, head.y - 1.4),
      ],
      color,
    );
  }
  if (style === 'long') {
    rr(ctx, head.x - headR - 1.4, head.y - 2, 3.4, headR * 1.5, 1.6, color);
    rr(ctx, head.x + headR - 2, head.y - 2, 3.4, headR * 1.5, 1.6, color);
  }
  // Fringe notches.
  poly(
    ctx,
    [
      pt(head.x - headR, head.y - 1),
      pt(head.x - 3, head.y - 3.6),
      pt(head.x - 0.4, head.y - 1.2),
      pt(head.x + 2.6, head.y - 4),
      pt(head.x + headR, head.y - 1),
      pt(head.x + headR, head.y - 3),
      pt(head.x - headR, head.y - 4),
    ],
    dark,
    0.55,
  );
}

export function shadowUnder(ctx: CanvasRenderingContext2D, f: Skeleton): void {
  ell(ctx, f.cx, GROUND + 2.2, 12, 3.2, 0x000000, 0.22);
}
