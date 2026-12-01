/**
 * Engineer — a stocky field mechanic. Identity is the hard hat with lamp, the
 * goggles, the riveted pauldron, the tool belt and the pipe backpack.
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

function drawPack(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette, full: boolean): void {
  const x = f.chest.x;
  const top = f.chest.y - 1.5;
  const w = f.side ? 11 : 15;
  const body = pal.metalDark;
  const lit = pal.metal;
  if (f.side) {
    rr(ctx, x - 11.5, top + 2, 9.6, 14, 3.4, body);
    rr(ctx, x - 10.8, top + 3, 8.2, 12, 3, lit);
    rr(ctx, x - 10.2, top + 4.2, 3, 8, 1, lighten(lit, 0.22), 0.4);
    // Vent pipe.
    seg(ctx, [pt(x - 9.4, top + 2.5), pt(x - 10.6, top - 3.2), pt(x - 6.4, top - 4.6)], 1.8, pal.metal, darken(pal.metal, 0.4));
    ell(ctx, x - 6, top - 5, 1.6, 1.6, pal.glow, 0.9);
    return;
  }
  rr(ctx, x - w / 2, top + 1.6, w, 13.4, 3.6, body);
  rr(ctx, x - w / 2 + 0.9, top + 2.4, w - 1.8, 11.8, 3, lit);
  rr(ctx, x - w / 2 + 2.2, top + 3.4, 3.2, 6, 1, lighten(lit, 0.22), 0.4);
  // Twin vents and a status lamp.
  for (const dx of [-4, 4]) {
    rr(ctx, x + dx - 1.6, top + 1, 3.2, 2.4, 0.9, pal.metalDark);
    if (full) rr(ctx, x + dx - 1.2, top + 1.4, 2.4, 1.2, 0.5, 0x0b0e14, 0.7);
  }
  ell(ctx, x + w / 2 - 3.2, top + 11.4, 1.5, 1.5, pal.glow, 0.85);
  ell(ctx, x + w / 2 - 3.2, top + 11.4, 2.6, 2.6, pal.glow, 0.16);
}

function drawTorso(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const { chest, hip } = f;
  const w = f.side ? 15.4 : 18.2;
  const x = chest.x - w / 2;
  // Padded work jacket.
  rr(ctx, x - 0.4, chest.y - 2.2, w + 0.8, 17.4, 5, pal.clothDark);
  rr(ctx, x + 0.4, chest.y - 1.4, w - 0.8, 15.4, 4.4, pal.cloth);
  rr(ctx, x + 2.6, chest.y - 0.4, 4.6, 6.4, 1.6, lighten(pal.cloth, 0.16), 0.3);
  // Backpack straps over both shoulders explain the pack in front views.
  for (const s of [-1, 1]) {
    seg(ctx, [pt(chest.x + s * 5.6, chest.y - 2.4), pt(chest.x + s * 5.2, chest.y + 9)], 2, pal.leatherDark);
    ell(ctx, chest.x + s * 5.4, chest.y + 4, 0.8, 0.8, pal.metal, 0.7);
  }
  // Buttons and chest seam.
  seg(ctx, [pt(chest.x - 1.4, chest.y + 0.6), pt(chest.x - 1.4, chest.y + 11.6)], 1, pal.clothDark, 0.8);
  for (let i = 0; i < 3; i++) ell(ctx, chest.x + 0.8, chest.y + 2 + i * 3.4, 0.8, 0.8, pal.trim, 0.9);
  // Harness straps.
  seg(ctx, [pt(x + 2.2, chest.y - 1), pt(x + w - 4.2, chest.y + 11)], 2, pal.leatherDark);
  seg(ctx, [pt(x + w - 2.6, chest.y - 0.4), pt(x + 4.2, chest.y + 11)], 1.8, pal.leatherDark);
  rr(ctx, chest.x - 1.8, chest.y + 5, 3.6, 3.6, 1, pal.metal);
  ell(ctx, chest.x, chest.y + 6.8, 1.2, 1.2, pal.trim);
  // Tool belt.
  rr(ctx, x - 0.6, hip.y - 3.8, w + 1.2, 4.6, 1.4, pal.leather);
  rr(ctx, hip.x - 2.2, hip.y - 3.5, 4.4, 4, 1.1, pal.metalDark);
  if (!f.back) {
    // Wrench and a hanging pouch.
    const wx = f.side ? hip.x + 4.6 : hip.x + 6.2;
    seg(ctx, [pt(wx, hip.y - 2.2), pt(wx + 0.6, hip.y + 5.2)], 1.7, pal.metal);
    ell(ctx, wx + 0.7, hip.y + 5.6, 1.7, 1.7, pal.metal, 0.9);
    ell(ctx, wx + 0.7, hip.y + 5.6, 0.8, 0.8, pal.metalDark);
    rr(ctx, f.side ? hip.x - 5.4 : hip.x - 7.2, hip.y - 2.8, 4, 5.4, 1.4, pal.leatherDark);
  }
}

function drawArmOne(ctx: CanvasRenderingContext2D, arm: Skeleton['armA'], pal: Palette, heavy: boolean): void {
  if (heavy) {
    // Work-suit upper arm, then a big riveted gauntlet so the limb reads as an
    // arm with a tool, not a shield stuck to the shoulder.
    limb(ctx, [arm.a, arm.b], 4.8, pal.clothDark, darken(pal.clothDark, 0.45));
    limb(ctx, [arm.b, arm.c], 5.2, pal.metal, pal.metalDark);
    rr(ctx, arm.b.x - 2.6, arm.b.y - 1.4, 5.2, 2.8, 1.1, pal.leatherDark);
    rr(ctx, arm.b.x - 1.2, arm.b.y - 1, 2.4, 2, 0.6, pal.metalLight, 0.6);
    // Gauntlet fist with knuckle plates and a thumb.
    rr(ctx, arm.c.x - 2.7, arm.c.y - 2.5, 5.4, 4.8, 1.9, pal.metalDark);
    rr(ctx, arm.c.x - 2.2, arm.c.y - 2.1, 4.4, 3, 1.3, pal.metal);
    for (const dx of [-1.4, 0.2, 1.8]) ell(ctx, arm.c.x + dx, arm.c.y - 0.4, 0.8, 0.7, pal.metalLight, 0.55);
    ell(ctx, arm.c.x + 2.5, arm.c.y + 1.2, 1.1, 1, pal.metalDark);
    ell(ctx, arm.c.x - 0.4, arm.c.y + 1.7, 1.2, 0.8, pal.metalLight, 0.2);
    return;
  }
  limb(ctx, [arm.a, arm.b, arm.c], 4.8, pal.cloth, pal.clothDark);
  rr(ctx, arm.b.x - 2.3, arm.b.y - 1.2, 4.6, 2.4, 1, pal.leather);
  ell(ctx, arm.c.x, arm.c.y, 2.4, 2.4, pal.leather);
  ell(ctx, arm.c.x - 0.4, arm.c.y - 0.5, 1.3, 1.1, lighten(pal.leather, 0.25), 0.5);
}

function drawLegOne(ctx: CanvasRenderingContext2D, leg: Skeleton['legA'], pal: Palette, back = false): void {
  const fill = back ? darken(pal.clothDark, 0.35) : pal.clothDark;
  limb(ctx, [leg.a, leg.b, leg.c], 5.4, fill, darken(fill, 0.4));
  rr(ctx, leg.b.x - 2.7, leg.b.y - 1.7, 5.4, 3.4, 1.4, pal.leatherDark);
  ell(ctx, leg.b.x, leg.b.y, 1, 1, pal.metal, 0.9);
  rr(ctx, leg.c.x - 4, leg.c.y - 3.4, 8, 5.2, 1.8, pal.leatherDark);
  rr(ctx, leg.c.x - 3.4, leg.c.y - 2.9, 6.8, 1.6, 0.7, pal.metalDark, 0.9);
  ell(ctx, leg.c.x + (leg.c.x > leg.a.x ? 2.2 : -2.2), leg.c.y + 0.8, 1.9, 1.1, pal.metalDark);
}

export function drawEngineerBody(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  if (f.side) {
    drawPack(ctx, f, pal, false);
    drawArmOne(ctx, f.armB, pal, false);
    drawTorso(ctx, f, pal);
    drawLegOne(ctx, f.legB, pal, true);
    drawLegOne(ctx, f.legA, pal);
    drawArmOne(ctx, f.armA, pal, true);
    ell(ctx, f.armA.a.x + 1.2, f.armA.a.y, 5.6, 4.4, pal.metalDark);
    ell(ctx, f.armA.a.x + 1.2, f.armA.a.y - 0.3, 5, 3.8, pal.metal);
    ell(ctx, f.armA.a.x + 1.2, f.armA.a.y - 1.2, 2.6, 1.4, pal.metalLight, 0.35);
    return;
  }
  if (!f.back) drawPack(ctx, f, pal, false);
  drawLegOne(ctx, f.legA, pal);
  drawLegOne(ctx, f.legB, pal);
  drawTorso(ctx, f, pal);
  drawArmOne(ctx, f.armA, pal, true);
  drawArmOne(ctx, f.armB, pal, false);
  // Riveted pauldron on the heavy arm.
  ell(ctx, f.armA.a.x, f.armA.a.y + 0.2, 5.4, 4.4, pal.metalDark);
  ell(ctx, f.armA.a.x, f.armA.a.y - 0.2, 4.8, 3.8, pal.metal);
  ell(ctx, f.armA.a.x - 0.9, f.armA.a.y - 1.3, 2.5, 1.5, pal.metalLight, 0.35);
  for (const dx of [-2.8, 2.8]) ell(ctx, f.armA.a.x + dx, f.armA.a.y + 1.6, 0.6, 0.6, pal.trim, 0.85);
  if (f.back) drawPack(ctx, f, pal, true);
}

function drawGoggles(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette, lift: number): void {
  if (f.back) return;
  const { head } = f;
  const y = head.y - lift;
  const x = head.x;
  const strap = pal.leatherDark;
  if (f.side) {
    seg(ctx, [pt(x - 7.4, y), pt(x + 1.2, y)], 1.6, strap);
    rr(ctx, x + 1.4, y - 2, 4.8, 4, 1.6, pal.metalDark);
    ell(ctx, x + 3.8, y, 1.8, 1.5, pal.glow, 0.55);
    ell(ctx, x + 4.2, y - 0.4, 0.6, 0.5, 0xf7faff, 0.85);
    rr(ctx, x - 0.4, y - 1.4, 1.4, 2.8, 0.6, pal.trim);
    return;
  }
  for (const dx of [-3.5, 3.5]) {
    rr(ctx, x + dx - 2.3, y - 1.9, 4.6, 3.8, 1.5, pal.metalDark);
    ell(ctx, x + dx, y, 1.7, 1.4, pal.glow, 0.5);
    ell(ctx, x + dx - 0.5, y - 0.5, 0.6, 0.5, 0xf7faff, 0.85);
  }
  rr(ctx, x - 6.8, y - 0.7, 13.6, 1.4, 0.6, strap);
  rr(ctx, x - 0.5, y - 0.9, 1, 1.8, 0.4, pal.trim);
}

function drawHardHat(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const { head } = f;
  const x = head.x;
  const y = head.y;
  const c = pal.trim;
  const dark = darken(c, 0.3);
  // Brim.
  ell(ctx, x + (f.side ? 1.4 : 0), y - 5.6, 12.2, 3, dark);
  ell(ctx, x + (f.side ? 1.4 : 0), y - 6.1, 11.6, 2.3, c);
  // Dome.
  poly(
    ctx,
    [
      pt(x - 8.4, y - 6.2),
      pt(x - 6.6, y - 11.4),
      pt(x - 1, y - 13.2),
      pt(x + 5, y - 12),
      pt(x + 8, y - 6.2),
    ],
    c,
  );
  poly(
    ctx,
    [pt(x - 5.4, y - 11.2), pt(x - 1, y - 12.6), pt(x + 3.6, y - 11.4), pt(x + 4.4, y - 7), pt(x - 6, y - 7)],
    lighten(c, 0.22),
    0.35,
  );
  rr(ctx, x - 8, y - 8.2, 16, 2, 0.9, dark);
  // Head lamp.
  const lx = f.side ? x + 7.4 : x + 4.6;
  rr(ctx, lx - 1.8, y - 9.4, 3.6, 3.4, 1.2, pal.metalDark);
  ell(ctx, lx, y - 7.7, 1.3, 1.3, pal.glow);
  ell(ctx, lx, y - 7.7, 2.4, 2.4, pal.glow, 0.16);
}

export function drawEngineerHead(
  ctx: CanvasRenderingContext2D,
  f: Skeleton,
  pal: Palette,
  look: Look,
): void {
  drawSkull(ctx, f, pal.skin, pal.skinDark, pal.skinLight);
  drawEyes(ctx, f, 0x2a2118, 0, 0.1);
  if (!f.back) {
    // Stubble along the jaw.
    ell(ctx, f.head.x, f.head.y + 6.6, 6.4, 2.6, darken(pal.skin, 0.22), 0.35);
  }
  if (look.hat === 0) {
    // Side tufts show under the hard hat so the head is not a bald dome.
    drawHair(ctx, f, pal.hair, 'short');
    drawHardHat(ctx, f, pal);
    // Goggles pushed up onto the helmet.
    drawGoggles(ctx, f, pal, 7.2);
  } else {
    drawGoggles(ctx, f, pal, 4.4);
    drawHair(ctx, f, pal.hair, 'short');
  }
}

export function engineerGlow(pal: Palette): number {
  return pal.glow;
}
