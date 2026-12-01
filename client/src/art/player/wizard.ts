/**
 * Wizard — a floor-length robe, wide sleeves, a long beard and the pointed
 * brimmed hat. The silhouette is unmistakable even when the robe is recoloured.
 */
import { darken, lighten } from '../palette';
import type { Look, Palette } from './types';
import {
  drawEyes,
  drawHair,
  drawLeg,
  drawSkull,
  ell,
  poly,
  pt,
  rr,
  seg,
  taper,
  type Skeleton,
} from './rig';

function robeHem(f: Skeleton): number {
  return f.side ? 51.5 : 50.5;
}

function drawRobe(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const top = f.chest.y - 2.6;
  const hem = robeHem(f);
  const cx = f.chest.x;
  const flare = 5.5 + f.cape * 2.6;
  if (f.side) {
    poly(
      ctx,
      [
        pt(cx - 6.6, top),
        pt(cx + 6, top + 0.4),
        pt(cx + 7.6, hem - 3),
        pt(cx + 3, hem + 1.2),
        pt(cx - 3.5 - f.cape * 2.2, hem + 2),
        pt(cx - 8.6 - f.cape * 3.4, hem - 3.6),
        pt(cx - 7.4, top + 7),
      ],
      pal.cloth,
    );
    seg(ctx, [pt(cx - 7 - f.cape * 3, hem - 1.4), pt(cx + 7, hem - 1)], 1.7, pal.trim, 0.55);
    seg(ctx, [pt(cx - 5, top + 6), pt(cx - 6.5 - f.cape * 2, hem - 2)], 0.8, pal.clothDark, 0.65);
    seg(ctx, [pt(cx + 1, top + 7), pt(cx + 1.8, hem - 2)], 0.8, pal.clothDark, 0.45);
    return;
  }
  poly(
    ctx,
    [
      pt(cx - 7, top),
      pt(cx + 7, top),
      pt(cx + 8 + flare, hem - 2),
      pt(cx + 2.4, hem + 2.6),
      pt(cx - 2.4, hem + 2.6),
      pt(cx - 8 - flare, hem - 2),
    ],
    pal.cloth,
  );
  // Under-robe opening down the centre gives the bell a front and back.
  poly(
    ctx,
    [pt(cx - 2.2, top + 3), pt(cx + 2.2, top + 3), pt(cx + 3.2, hem - 1), pt(cx, hem + 1.4), pt(cx - 3.2, hem - 1)],
    pal.clothDark,
    0.55,
  );
  seg(ctx, [pt(cx - 2.6, top + 4), pt(cx - 3.4, hem - 2)], 0.8, pal.trim, 0.35);
  seg(ctx, [pt(cx + 2.6, top + 4), pt(cx + 3.4, hem - 2)], 0.8, pal.trim, 0.35);
  seg(ctx, [pt(cx - 8 - flare, hem - 1.6), pt(cx, hem + 1.8), pt(cx + 8 + flare, hem - 1.6)], 1.8, pal.trim, 0.55);
  for (const dx of [-4.2, 0, 4.2]) {
    seg(ctx, [pt(cx + dx * 0.55, top + 7), pt(cx + dx, hem - 1)], 0.9, pal.clothDark, 0.5);
  }
}

function drawTorso(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const { chest, hip } = f;
  const w = f.side ? 13.6 : 15.6;
  rr(ctx, chest.x - w / 2, chest.y - 2.4, w, 15.5, 5.5, pal.cloth);
  rr(ctx, chest.x - w / 2 + 1.4, chest.y - 1.3, w - 2.8, 3.2, 1.6, pal.clothLight, 0.34);
  // High collar and shoulder mantle.
  poly(
    ctx,
    [pt(chest.x - 7.4, chest.y - 1.6), pt(chest.x - 2.4, chest.y - 4.6), pt(chest.x - 1.2, chest.y + 2), pt(chest.x - 7, chest.y + 3.4)],
    pal.clothDark,
  );
  if (!f.side) {
    poly(
      ctx,
      [pt(chest.x + 7.4, chest.y - 1.6), pt(chest.x + 2.4, chest.y - 4.6), pt(chest.x + 1.2, chest.y + 2), pt(chest.x + 7, chest.y + 3.4)],
      pal.clothDark,
    );
  }
  ell(ctx, chest.x, chest.y - 4.2, 2.1, 1.7, pal.trim);
  // Wide cloth sash tied on one hip, with two ribbon tails hanging together.
  rr(ctx, hip.x - w / 2 - 0.8, hip.y - 3.8, w + 1.6, 5, 1.6, pal.classColor);
  rr(ctx, hip.x - w / 2 - 0.8, hip.y - 1.2, w + 1.6, 1.2, 0.5, lighten(pal.classColor, 0.3), 0.55);
  const knotX = f.side ? hip.x + 4.2 : hip.x - 5.6;
  // Ribbon ends in the sash colour, with gold tips: gold bars here read as a
  // second emblem and pull the eye away from the face.
  taper(ctx, pt(knotX - 0.2, hip.y + 0.3), 1.3, pt(knotX - 1.6, hip.y + 7.4), 0.8, pal.classColor);
  taper(ctx, pt(knotX + 0.8, hip.y + 0.3), 1.1, pt(knotX + 0.4, hip.y + 6.2), 0.7, lighten(pal.classColor, 0.12));
  ell(ctx, knotX - 1.7, hip.y + 7.6, 0.8, 0.9, pal.trim);
  ell(ctx, knotX + 0.4, hip.y + 6.5, 0.7, 0.8, pal.trim);
  ell(ctx, knotX, hip.y - 1.2, 2.2, 2, pal.trimDark);
  ell(ctx, knotX - 0.5, hip.y - 1.7, 0.9, 0.7, lighten(pal.trim, 0.35), 0.6);
}

function drawSleeve(
  ctx: CanvasRenderingContext2D,
  arm: Skeleton['armA'],
  pal: Palette,
  lift = 0,
): void {
  // In profile the sleeve sits on top of the robe, so it needs its own darker
  // value or the arm disappears into the bell of the robe.
  const cloth = lift > 0 ? darken(pal.cloth, lift) : pal.cloth;
  taper(ctx, arm.a, 6.2, arm.c, 3.1, darken(cloth, 0.42));
  taper(ctx, arm.a, 5.6, arm.b, 4.1, cloth);
  taper(ctx, arm.b, 4.1, arm.c, 3, cloth);
  // Wide bell cuff, then the hand.
  rr(ctx, arm.c.x - 3, arm.c.y - 2.6, 6, 2.8, 1.1, pal.trim, 0.9);
  rr(ctx, arm.c.x - 3, arm.c.y + 0.1, 6, 0.9, 0.4, darken(pal.trim, 0.35), 0.7);
  ell(ctx, arm.c.x, arm.c.y + 1.5, 2.2, 2.1, pal.skin);
  ell(ctx, arm.c.x - 0.5, arm.c.y + 1, 1, 0.8, pal.skinLight, 0.4);
}

function drawLegs(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  if (f.side) drawLeg(ctx, f.legB, 4.6, pal.clothDark, darken(pal.clothDark, 0.4), pal.boot, 4.4);
  drawLeg(ctx, f.legA, 4.6, pal.clothDark, darken(pal.clothDark, 0.4), pal.boot, 4.4);
  if (!f.side) drawLeg(ctx, f.legB, 4.6, pal.clothDark, darken(pal.clothDark, 0.4), pal.boot, 4.4);
}

export function drawWizardBody(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  if (f.side) {
    drawLegs(ctx, f, pal);
    drawSleeve(ctx, f.armB, pal);
    drawRobe(ctx, f, pal);
    drawTorso(ctx, f, pal);
    drawSleeve(ctx, f.armA, pal, 0.18);
    return;
  }
  drawLegs(ctx, f, pal);
  drawRobe(ctx, f, pal);
  drawTorso(ctx, f, pal);
  drawSleeve(ctx, f.armA, pal);
  drawSleeve(ctx, f.armB, pal);
}

function drawBeard(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  if (f.back) return;
  const { head } = f;
  const white = pal.hair;
  const shade = darken(white, 0.22);
  if (f.side) {
    poly(
      ctx,
      [
        pt(head.x + 1, head.y + 6),
        pt(head.x + 6.6, head.y + 7.2),
        pt(head.x + 4.6, head.y + 13.6),
        pt(head.x + 2.5, head.y + 12),
        pt(head.x + 0.6, head.y + 14),
        pt(head.x - 1, head.y + 8),
      ],
      white,
    );
    seg(ctx, [pt(head.x + 3, head.y + 8), pt(head.x + 2.4, head.y + 13)], 0.8, shade, 0.6);
    return;
  }
  poly(
    ctx,
    [
      pt(head.x - 6.2, head.y + 3.4),
      pt(head.x - 5.2, head.y + 8.6),
      pt(head.x - 2.8, head.y + 13.2),
      pt(head.x, head.y + 15.6),
      pt(head.x + 2.8, head.y + 13.2),
      pt(head.x + 5.2, head.y + 8.6),
      pt(head.x + 6.2, head.y + 3.4),
      pt(head.x + 2.4, head.y + 5.4),
      pt(head.x, head.y + 4),
      pt(head.x - 2.4, head.y + 5.4),
    ],
    white,
  );
  // Moustache bridges the nose and beard.
  ell(ctx, head.x - 2, head.y + 4.2, 2.4, 1.2, white);
  ell(ctx, head.x + 2, head.y + 4.2, 2.4, 1.2, white);
  ell(ctx, head.x, head.y + 4.6, 1.2, 0.9, darken(white, 0.18), 0.5);
  seg(ctx, [pt(head.x - 3.4, head.y + 6), pt(head.x - 4.2, head.y + 14)], 0.8, shade, 0.55);
  seg(ctx, [pt(head.x + 1, head.y + 6.5), pt(head.x + 1.4, head.y + 15)], 0.8, shade, 0.55);
  seg(ctx, [pt(head.x + 4, head.y + 6), pt(head.x + 3.4, head.y + 12.5)], 0.8, shade, 0.45);
}

function drawWizardHat(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const { head } = f;
  const x = head.x;
  const y = head.y;
  const tilt = f.lean * 0.9 + (f.side ? 1.4 : 0);
  const c = pal.classColor;
  const dark = darken(c, 0.28);
  // Brim (viewed almost edge-on).
  ell(ctx, x + tilt * 0.4, y - 5.4, 12.2, 3.2, dark);
  ell(ctx, x + tilt * 0.4, y - 6.1, 11.6, 2.5, c);
  ell(ctx, x + tilt * 0.4 - 2, y - 6.6, 5, 0.9, lighten(c, 0.25), 0.4);
  // Cone.
  poly(
    ctx,
    [
      pt(x - 7.2, y - 6.2),
      pt(x + 7.2, y - 6.2),
      pt(x + 2.6 + tilt, y - 20.5),
      pt(x - 1.2 + tilt, y - 22),
    ],
    c,
  );
  poly(
    ctx,
    [
      pt(x + 1.6, y - 6.2),
      pt(x + 7.2, y - 6.2),
      pt(x + 2.6 + tilt, y - 20.5),
    ],
    dark,
    0.75,
  );
  // Band, buckle and stars.
  rr(ctx, x - 7.4, y - 8.4, 14.8, 2.8, 1.1, pal.trim);
  rr(ctx, x - 1.4, y - 8.8, 2.8, 3.6, 0.9, pal.trimDark);
  ell(ctx, x - 3.4, y - 12.4, 0.7, 0.7, lighten(pal.glow, 0.2), 0.9);
  ell(ctx, x + 1.6, y - 15.2, 0.55, 0.55, lighten(pal.glow, 0.2), 0.8);
  ell(ctx, x + tilt, y - 21, 1.2, 1.2, pal.glow, 0.9);
}

export function drawWizardHead(
  ctx: CanvasRenderingContext2D,
  f: Skeleton,
  pal: Palette,
  look: Look,
): void {
  drawSkull(ctx, f, pal.skin, pal.skinDark, pal.skinLight);
  drawEyes(ctx, f, 0x2a2118, 0, 0.1);
  if (!f.back) {
    // Nose and a warm cheek keep the face readable under the brim.
    ell(ctx, f.head.x + (f.side ? 3.4 : 0), f.head.y + 2.4, 1.2, 1.5, pal.skinDark, 0.7);
    ell(ctx, f.head.x - 4.6, f.head.y + 3.2, 1.8, 1.1, 0xef8f7a, 0.18);
    ell(ctx, f.head.x + 4.6, f.head.y + 3.2, 1.8, 1.1, 0xef8f7a, 0.18);
  }
  // Long white hair over the ears.
  drawHair(ctx, f, pal.hair, 'long');
  drawBeard(ctx, f, pal);
  if (look.hat === 0) {
    drawWizardHat(ctx, f, pal);
    return;
  }
  // Bushy brows under any cosmetic hat.
  if (!f.back) {
    seg(ctx, [pt(f.head.x - 5.4, f.head.y - 2.6), pt(f.head.x - 1.6, f.head.y - 2.1)], 1.4, pal.hair, 0.95);
    seg(ctx, [pt(f.head.x + 5.4, f.head.y - 2.6), pt(f.head.x + 1.6, f.head.y - 2.1)], 1.4, pal.hair, 0.95);
  }
}
