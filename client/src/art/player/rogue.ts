/**
 * Rogue — a lean hooded duelist. Identity is the pointed hood, face scarf,
 * cropped cloak, strapped leathers and the dagger at the belt.
 */
import { darken, lighten } from '../palette';
import type { Look, Palette } from './types';
import {
  drawEyes,
  drawHair,
  drawSkull,
  ell,
  limb,
  poly,
  pt,
  rr,
  seg,
  type Skeleton,
} from './rig';

function drawCloak(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const top = f.chest.y - 2;
  const c = darken(pal.cloth, f.back ? 0.58 : 0.46);
  const fold = darken(c, 0.34);
  const wave = f.cape;
  if (f.side) {
    poly(
      ctx,
      [
        pt(f.chest.x - 0.6, top + 1),
        pt(f.chest.x - 4.8 - wave * 2, top + 2.6),
        pt(f.chest.x - 6.8 - wave * 3.6, top + 12 + wave * 2),
        pt(f.chest.x - 5.6 - wave * 4.6, top + 18 + wave * 3),
        pt(f.chest.x - 3.2 - wave * 2.4, top + 15.5),
        pt(f.chest.x - 2, top + 17 + wave * 2),
        pt(f.chest.x - 1.2, top + 9),
      ],
      c,
    );
    seg(ctx, [pt(f.chest.x - 2, top + 3), pt(f.chest.x - 5.6 - wave * 4, top + 16 + wave * 2)], 0.9, fold, 0.65);
    return;
  }
  if (f.back) {
    const spread = 8 + wave * 1.6;
    poly(
      ctx,
      [
        pt(f.chest.x - 7, top + 0.5),
        pt(f.chest.x - spread, top + 12 + wave * 2),
        pt(f.chest.x - 3.4, top + 14.5 + wave * 2.4),
        pt(f.chest.x, top + 13.4),
        pt(f.chest.x + 3.4, top + 14.5 + wave * 2.4),
        pt(f.chest.x + spread, top + 12 + wave * 2),
        pt(f.chest.x + 7, top + 0.5),
      ],
      c,
    );
    seg(ctx, [pt(f.chest.x, top + 2), pt(f.chest.x, top + 12.5)], 0.9, fold, 0.6);
    seg(ctx, [pt(f.chest.x - 3.6, top + 3.4), pt(f.chest.x - 4.4, top + 11.5)], 0.8, fold, 0.4);
    seg(ctx, [pt(f.chest.x + 3.6, top + 3.4), pt(f.chest.x + 4.4, top + 11.5)], 0.8, fold, 0.4);
  } else {
    for (const s of [-1, 1]) {
      poly(
        ctx,
        [
          pt(f.chest.x + s * 6.2, top + 3),
          pt(f.chest.x + s * (8.2 + wave * 1.2), top + 10),
          pt(f.chest.x + s * (9 + wave * 1.8), top + 18.5),
          pt(f.chest.x + s * (5 + wave * 0.8), top + 16),
          pt(f.chest.x + s * 4.2, top + 8),
        ],
        c,
      );
    }
  }
  // Quilted shoulder mantle sits over the cloak in every view.
  rr(ctx, f.chest.x - 8.6, top + 0.2, 17.2, 5.2, 2.4, darken(c, 0.22));
  rr(ctx, f.chest.x - 8.6, top + 0.2, 17.2, 1.5, 0.8, lighten(c, 0.2), 0.3);
}

function drawTorso(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const { chest, hip } = f;
  const w = f.side ? 12.6 : 15.4;
  const x = chest.x - w / 2;
  // Leather jerkin.
  rr(ctx, x, chest.y - 2, w, 16, 4.6, pal.leatherDark);
  rr(ctx, x + 1, chest.y - 1.2, w - 2, 13.4, 3.8, pal.leather);
  rr(ctx, x + 2.4, chest.y - 0.2, 3, 8.2, 1.3, lighten(pal.leather, 0.18), 0.35);
  // Cross strap and clasp.
  seg(ctx, [pt(x + 2, chest.y + 1), pt(x + w - 2.4, chest.y + 9)], 2.1, pal.leatherDark);
  ell(ctx, x + w / 2, chest.y + 5, 1.3, 1.3, pal.trim);
  // Belt, buckle and pouches.
  rr(ctx, x - 0.6, hip.y - 3.6, w + 1.2, 4.2, 1.4, pal.leatherDark);
  rr(ctx, hip.x - 2, hip.y - 3.3, 4, 3.6, 1, pal.trimDark);
  rr(ctx, hip.x + (f.side ? 1.2 : 4.6), hip.y - 2.8, 4.2, 5, 1.4, pal.leather, 0.95);
  rr(ctx, hip.x + (f.side ? 1.2 : 4.6), hip.y - 2.8, 4.2, 1.2, 0.6, lighten(pal.leather, 0.2), 0.5);
  // Dagger on the far hip.
  const dx = f.side ? hip.x - 3.4 : hip.x - 7.4;
  seg(ctx, [pt(dx, hip.y - 2.6), pt(dx - 1.4, hip.y + 4)], 1.6, pal.metalDark);
  seg(ctx, [pt(dx, hip.y - 2.6), pt(dx - 1.4, hip.y + 4)], 0.8, pal.metal, 0.8);
  rr(ctx, dx - 1.8, hip.y - 4, 3.4, 1.6, 0.7, pal.trim);
}

function drawArmOne(ctx: CanvasRenderingContext2D, arm: Skeleton['armA'], pal: Palette): void {
  limb(ctx, [arm.a, arm.b, arm.c], 4.4, pal.leather, pal.leatherDark);
  rr(ctx, arm.b.x - 2.1, arm.b.y - 1.1, 4.2, 2.2, 0.9, pal.leatherDark);
  ell(ctx, arm.b.x, arm.b.y, 1, 1, pal.trim, 0.9);
  ell(ctx, arm.c.x, arm.c.y, 2.2, 2.2, pal.skinDark);
  ell(ctx, arm.c.x - 0.3, arm.c.y - 0.5, 1.2, 1.1, pal.skin, 0.9);
}

function drawLegs(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const drawOne = (leg: Skeleton['legA'], back = false): void => {
    const fill = back ? darken(pal.leatherDark, 0.35) : pal.leatherDark;
    limb(ctx, [leg.a, leg.b, leg.c], 4.8, fill, darken(fill, 0.4));
    rr(ctx, leg.b.x - 2.4, leg.b.y - 1.6, 4.8, 3.2, 1.3, pal.leather);
    ell(ctx, leg.b.x - 0.4, leg.b.y - 0.4, 1.2, 1.1, pal.leather, 0.8);
    // Wrapped boot.
    rr(ctx, leg.c.x - 3.3, leg.c.y - 3, 6.6, 4.6, 1.6, pal.boot);
    seg(ctx, [pt(leg.c.x - 3.1, leg.c.y - 2), pt(leg.c.x + 3.1, leg.c.y - 1)], 0.7, lighten(pal.boot, 0.2), 0.5);
  };
  if (f.side) drawOne(f.legB, true);
  drawOne(f.legA);
  if (!f.side) drawOne(f.legB);
}

export function drawRogueBody(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  if (f.side) {
    drawCloak(ctx, f, pal);
    drawArmOne(ctx, f.armB, pal);
    drawTorso(ctx, f, pal);
    drawLegs(ctx, f, pal);
    drawArmOne(ctx, f.armA, pal);
    return;
  }
  if (!f.back) drawCloak(ctx, f, pal);
  drawLegs(ctx, f, pal);
  drawTorso(ctx, f, pal);
  drawArmOne(ctx, f.armA, pal);
  drawArmOne(ctx, f.armB, pal);
  if (f.back) drawCloak(ctx, f, pal);
}

/** Face scarf: covers nose and mouth in every front-facing view. */
function drawScarf(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const { head } = f;
  const c = pal.classColor;
  if (f.side) {
    poly(
      ctx,
      [
        pt(head.x - 1, head.y + 3),
        pt(head.x + 7, head.y + 4.4),
        pt(head.x + 6.4, head.y + 7.4),
        pt(head.x - 1, head.y + 7.4),
      ],
      c,
    );
    poly(ctx, [pt(head.x - 2, head.y + 4), pt(head.x - 9, head.y + 6), pt(head.x - 7, head.y + 9), pt(head.x - 1, head.y + 7)], c, 0.85);
    return;
  }
  rr(ctx, head.x - 6.4, head.y + 3.4, 12.8, 5.2, 2, c);
  rr(ctx, head.x - 6.4, head.y + 3.4, 12.8, 1.4, 0.7, lighten(c, 0.22), 0.4);
  // Knot and tail on one side.
  ell(ctx, head.x + 6.6, head.y + 5.2, 1.4, 1.4, darken(c, 0.2));
  poly(ctx, [pt(head.x + 7, head.y + 5), pt(head.x + 10, head.y + 8), pt(head.x + 8, head.y + 10), pt(head.x + 6, head.y + 8)], darken(c, 0.12));
}

function drawHood(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const { head } = f;
  const x = head.x;
  const y = head.y;
  const c = darken(pal.cloth, 0.55);
  const rim = darken(pal.cloth, 0.72);
  if (f.back) {
    // Full back of the hood with the peak hanging down.
    poly(
      ctx,
      [
        pt(x - 10, y + 2),
        pt(x - 8, y - 8),
        pt(x - 2, y - 12.4),
        pt(x + 5, y - 11),
        pt(x + 9.6, y - 4),
        pt(x + 9, y + 8),
        pt(x + 2, y + 11),
        pt(x - 6, y + 9),
      ],
      c,
    );
    poly(
      ctx,
      [
        pt(x - 4, y - 8),
        pt(x + 1, y - 10.4),
        pt(x + 5, y - 7),
        pt(x + 2, y + 2),
        pt(x - 4, y - 2),
      ],
      lighten(c, 0.14),
      0.28,
    );
    seg(ctx, [pt(x, y - 9), pt(x + 1, y + 8)], 0.9, rim, 0.6);
    // Quilted hood seam and a clasp so the back is not a flat blob.
    seg(ctx, [pt(x - 4, y - 5), pt(x - 3, y + 7)], 0.7, lighten(c, 0.16), 0.32);
    seg(ctx, [pt(x + 4.4, y - 5), pt(x + 3.4, y + 7)], 0.7, lighten(c, 0.16), 0.32);
    rr(ctx, x - 2.4, y + 7.4, 4.8, 2, 0.8, pal.trimDark);
    ell(ctx, x, y + 8.4, 0.9, 0.9, pal.trim);
    return;
  }
  // Outer hood shell.
  poly(
    ctx,
    [
      pt(x - 11, y + 3),
      pt(x - 9, y - 7),
      pt(x - 3, y - 12),
      pt(x + 4, y - 11.4),
      pt(x + 9.6, y - 6),
      pt(x + 10.4, y + 4),
      pt(x + 7, y + 10),
      pt(x - 6, y + 10),
      pt(x - 10, y + 6),
    ],
    c,
  );
  // Face opening.
  ell(ctx, x + (f.side ? 1.4 : 0), y + 1.4, 7.4, 7.8, darken(c, 0.55));
  ell(ctx, x + (f.side ? 1.4 : 0), y + 1.8, 6.5, 7, pal.skinDark);
  // Hood rim highlight and peak.
  seg(ctx, [pt(x - 8, y - 5), pt(x - 2, y - 10.4), pt(x + 6, y - 7)], 1.3, lighten(c, 0.18), 0.4);
  poly(ctx, [pt(x - 2, y - 11), pt(x + 4, y - 15.6), pt(x + 6, y - 9.4)], c);
  poly(ctx, [pt(x + 1, y - 11), pt(x + 4, y - 14), pt(x + 5, y - 10)], rim, 0.5);
}

export function drawRogueHead(
  ctx: CanvasRenderingContext2D,
  f: Skeleton,
  pal: Palette,
  look: Look,
): void {
  if (look.hat === 0) {
    drawHood(ctx, f, pal);
    if (!f.back) {
      ell(ctx, f.head.x + (f.side ? 1.4 : 0), f.head.y + 2.2, 5.2, 5.6, pal.skin, 0.94);
      drawEyes(ctx, f, 0x141018, pal.glow, 0.25);
      drawScarf(ctx, f, pal);
    }
    return;
  }
  drawSkull(ctx, f, pal.skin, pal.skinDark, pal.skinLight);
  drawEyes(ctx, f, 0x141018, pal.glow, 0.2);
  drawHair(ctx, f, pal.hair, 'wild');
  drawScarf(ctx, f, pal);
}
