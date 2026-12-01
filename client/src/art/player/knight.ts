/**
 * Knight — a heavy plate front-liner. Identity is the great helm, plume,
 * pauldrons, breastplate and tabard, not the suit colour.
 */
import { darken, lighten } from '../palette';
import { drawHelm } from './knight_helm';
import type { Look, Palette } from './types';
import {
  CX,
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

const ARMOR_W = 5.4;

function drawCape(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const cloth = f.back ? pal.cloth : darken(pal.cloth, 0.2);
  const fold = darken(cloth, 0.34);
  const w = f.cape;
  const top = f.chest.y - 0.5;
  if (f.side) {
    poly(
      ctx,
      [
        pt(f.chest.x - 0.5, top + 1),
        pt(f.chest.x - 4.6 - w * 2, top + 2.4),
        pt(f.chest.x - 7.2 - w * 3.8, top + 12 + w * 2),
        pt(f.chest.x - 6.2 - w * 5, top + 19.5 + w * 3),
        pt(f.chest.x - 3.8 - w * 2.6, top + 17),
        pt(f.chest.x - 2.6 - w * 1.4, top + 19 + w * 2),
        pt(f.chest.x - 1.6, top + 10),
      ],
      cloth,
    );
    seg(ctx, [pt(f.chest.x - 2, top + 3), pt(f.chest.x - 6 - w * 4, top + 18 + w * 2)], 1, fold, 0.7);
    seg(ctx, [pt(f.chest.x - 3.4, top + 4), pt(f.chest.x - 4.4 - w * 3, top + 17.5)], 0.8, fold, 0.45);
    return;
  }
  if (f.back) {
    // Full back panel with a curved, split hem.
    const spread = 8.2 + w * 1.8;
    poly(
      ctx,
      [
        pt(f.chest.x - 7, top + 0.5),
        pt(f.chest.x - spread, top + 13 + w * 2),
        pt(f.chest.x - spread * 0.55, top + 15.5 + w * 3),
        pt(f.chest.x - 2.4, top + 14),
        pt(f.chest.x + 2.4, top + 14),
        pt(f.chest.x + spread * 0.55, top + 15.5 + w * 3),
        pt(f.chest.x + spread, top + 13 + w * 2),
        pt(f.chest.x + 7, top + 0.5),
      ],
      cloth,
    );
    seg(ctx, [pt(f.chest.x, top + 2), pt(f.chest.x, top + 13)], 1, fold, 0.6);
    seg(ctx, [pt(f.chest.x - 4, top + 4), pt(f.chest.x - 5.2, top + 12.5)], 0.8, fold, 0.45);
    seg(ctx, [pt(f.chest.x + 4, top + 4), pt(f.chest.x + 5.2, top + 12.5)], 0.8, fold, 0.45);
    // Mantle clasp across the shoulders and a crest on the cape.
    rr(ctx, f.chest.x - 6.4, top + 0.4, 12.8, 2.4, 1, pal.trimDark);
    ell(ctx, f.chest.x, top + 1.6, 1.3, 1.3, pal.trim);
    poly(
      ctx,
      [pt(f.chest.x, top + 5.4), pt(f.chest.x + 3, top + 7.6), pt(f.chest.x, top + 12), pt(f.chest.x - 3, top + 7.6)],
      pal.trim,
      0.85,
    );
    ell(ctx, f.chest.x, top + 8.2, 1.2, 1.2, pal.classColor);
    return;
  }
  // Front view: only the two tails peek out beside the hips.
  for (const s of [-1, 1]) {
    poly(
      ctx,
      [
        pt(f.chest.x + s * 6.4, top + 3),
        pt(f.chest.x + s * (8.6 + w * 1.4), top + 10),
        pt(f.chest.x + s * (9.6 + w * 2.2), top + 19),
        pt(f.chest.x + s * (5.4 + w * 0.8), top + 17),
        pt(f.chest.x + s * 4.4, top + 8),
      ],
      cloth,
    );
    seg(ctx, [pt(f.chest.x + s * 6.6, top + 4), pt(f.chest.x + s * (8 + w * 1.6), top + 17)], 0.8, fold, 0.55);
  }
}

function drawTorso(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const { chest, hip } = f;
  const w = f.side ? 14.4 : 18.4;
  const x = chest.x - w / 2;
  // Padded arming coat under the plate.
  rr(ctx, x - 0.6, chest.y - 2.4, w + 1.2, 18, 5.5, pal.clothDark);
  // Breastplate.
  rr(ctx, x + 0.8, chest.y - 1.2, w - 1.6, 11.6, 4.8, pal.metal);
  rr(ctx, x + 2.6, chest.y - 0.2, w - 5.2, 3.2, 1.6, pal.metalLight, 0.34);
  seg(ctx, [pt(chest.x, chest.y + 1.4), pt(chest.x, chest.y + 9.6)], 1.1, pal.metalDark, 0.8);
  for (let i = 0; i < 2; i++) {
    rr(ctx, chest.x - 5, chest.y + 8.2 + i * 2.9, 10, 1.8, 0.8, pal.metalDark, 0.55);
  }
  // Gorget.
  rr(ctx, chest.x - 5.2, chest.y - 3.4, 10.4, 3.4, 1.4, pal.metalDark);
  rr(ctx, chest.x - 3.6, chest.y - 3.1, 7.2, 1.4, 0.7, pal.metalLight, 0.4);
  // Belt and buckle.
  rr(ctx, x - 0.4, hip.y - 3.7, w + 0.8, 4.4, 1.4, pal.leather);
  rr(ctx, hip.x - 2.6, hip.y - 3.5, 5.2, 4, 1.2, pal.trim);
  rr(ctx, hip.x - 1.4, hip.y - 2.5, 2.8, 2, 0.6, pal.trimDark);
  // Tabard hanging from the belt, front views only.
  if (!f.back) {
    const tx = f.side ? hip.x + 0.5 : hip.x;
    poly(
      ctx,
      [
        pt(tx - 4.6, hip.y - 0.5),
        pt(tx + 4.6, hip.y - 0.5),
        pt(tx + 5.2, hip.y + 10),
        pt(tx, hip.y + 12.4),
        pt(tx - 5.2, hip.y + 10),
      ],
      pal.cloth,
    );
    seg(ctx, [pt(tx - 4.7, hip.y + 0.2), pt(tx - 5.1, hip.y + 9.4)], 0.8, pal.trim, 0.7);
    seg(ctx, [pt(tx + 4.7, hip.y + 0.2), pt(tx + 5.1, hip.y + 9.4)], 0.8, pal.trim, 0.7);
    // Emblem.
    poly(
      ctx,
      [pt(tx, hip.y + 2.4), pt(tx + 2.5, hip.y + 4.2), pt(tx, hip.y + 7.4), pt(tx - 2.5, hip.y + 4.2)],
      pal.trim,
    );
    ell(ctx, tx, hip.y + 4.4, 1, 1, pal.classColor);
  }
}

function drawPauldrons(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  for (const arm of [f.armA, f.armB]) {
    ell(ctx, arm.a.x, arm.a.y + 0.4, 5.4, 4.3, pal.metalDark);
    ell(ctx, arm.a.x, arm.a.y, 4.8, 3.8, pal.metal);
    ell(ctx, arm.a.x - 0.8, arm.a.y - 1, 2.4, 1.5, pal.metalLight, 0.4);
    ell(ctx, arm.a.x, arm.a.y + 2.8, 1.1, 1.1, pal.trim);
  }
}

function drawArmOne(ctx: CanvasRenderingContext2D, arm: Skeleton['armA'], pal: Palette, back = false): void {
  // A cloth upper arm keeps the limb from reading as a spare leg next to the
  // steel greaves; the forearm and gauntlet stay plate.
  const sleeve = back ? darken(pal.cloth, 0.5) : pal.clothDark;
  const steel = back ? darken(pal.metal, 0.28) : pal.metal;
  const rim = back ? darken(pal.metal, 0.62) : pal.metalDark;
  limb(ctx, [arm.a, arm.b], 4.4, sleeve, rim);
  limb(ctx, [arm.b, arm.c], 4.2, steel, rim);
  rr(ctx, arm.b.x - 2.3, arm.b.y - 1.2, 4.6, 2.4, 1, pal.trimDark);
  ell(ctx, arm.c.x, arm.c.y, 2.5, 2.5, back ? darken(pal.metal, 0.5) : pal.metalDark);
  ell(ctx, arm.c.x - 0.4, arm.c.y - 0.6, 1.4, 1.3, steel, 0.9);
  seg(ctx, [pt(arm.c.x - 1.4, arm.c.y + 1.2), pt(arm.c.x + 1.4, arm.c.y + 1.2)], 0.6, 0x0b0e14, 0.4);
}

function drawLegOne(ctx: CanvasRenderingContext2D, leg: Skeleton['legA'], pal: Palette, back = false): void {
  const fill = back ? darken(pal.metal, 0.42) : pal.metal;
  limb(ctx, [leg.a, leg.b, leg.c], 5, fill, back ? darken(pal.metal, 0.62) : pal.metalDark);
  ell(ctx, leg.b.x, leg.b.y, 2.9, 2.9, fill);
  ell(ctx, leg.b.x - 0.6, leg.b.y - 0.8, 1.5, 1.4, pal.metalLight, back ? 0.2 : 0.5);
  rr(ctx, leg.c.x - 3.6, leg.c.y - 2.6, 7.2, 4.4, 1.7, back ? darken(pal.metal, 0.45) : pal.metalDark);
  rr(ctx, leg.c.x - 3.1, leg.c.y - 2.2, 6.2, 2.1, 1, fill, 0.9);
}

function drawLegs(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  if (f.side) drawLegOne(ctx, f.legB, pal, true);
  drawLegOne(ctx, f.legA, pal);
  if (!f.side) drawLegOne(ctx, f.legB, pal);
}

export function drawKnightBody(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  if (f.side) {
    drawCape(ctx, f, pal);
    drawArmOne(ctx, f.armB, pal, true);
    drawTorso(ctx, f, pal);
    drawLegs(ctx, f, pal);
    drawArmOne(ctx, f.armA, pal);
    drawPauldrons(ctx, f, pal);
    return;
  }
  if (!f.back) drawCape(ctx, f, pal);
  drawLegs(ctx, f, pal);
  drawTorso(ctx, f, pal);
  drawArmOne(ctx, f.armA, pal);
  drawArmOne(ctx, f.armB, pal);
  drawPauldrons(ctx, f, pal);
  if (f.back) drawCape(ctx, f, pal);
}

export function drawKnightHead(
  ctx: CanvasRenderingContext2D,
  f: Skeleton,
  pal: Palette,
  look: Look,
): void {
  if (look.hat === 0) {
    drawHelm(ctx, f, pal);
    return;
  }
  drawSkull(ctx, f, pal.skin, pal.skinDark, pal.skinLight);
  drawEyes(ctx, f, 0x2a2118, 0, 0.15);
  drawHair(ctx, f, pal.hair, 'short');
  if (!f.back) {
    // A stern brow sells the knight even without his helm.
    seg(ctx, [pt(f.head.x - 5, f.head.y - 2.3), pt(f.head.x - 1.8, f.head.y - 1.7)], 1.1, darken(pal.hair, 0.2), 0.9);
    seg(ctx, [pt(f.head.x + 5, f.head.y - 2.3), pt(f.head.x + 1.8, f.head.y - 1.7)], 1.1, darken(pal.hair, 0.2), 0.9);
  }
}

/** The tabard colour is the customisable part, but the plate stays steel. */
export function knightAccent(pal: Palette): number {
  return pal.classColor;
}

export const KNIGHT_CX = CX;
