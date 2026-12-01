/**
 * The knight's great helm, drawn per direction. Kept apart from the body so the
 * plate silhouette can be tuned without touching the outfit.
 */
import { lighten } from '../palette';
import { ell, poly, pt, rr, seg, taper, type Pt, type Skeleton } from './rig';
import type { Palette } from './types';

export function drawHelm(ctx: CanvasRenderingContext2D, f: Skeleton, pal: Palette): void {
  const { head, headR } = f;
  const x = head.x;
  const y = head.y;
  const metal = pal.metal;
  const dark = pal.metalDark;
  const light = pal.metalLight;

  // Neck guard behind the dome.
  rr(ctx, x - 5.8, y + headR - 2, 11.6, 6, 2.2, dark);
  rr(ctx, x - 4.4, y + headR - 0.6, 8.8, 3, 1.2, metal, 0.7);

  // Great helm: flat crown, tapered jaw. The silhouette is deliberately not a
  // circle so it never reads as a hood or a robot head.
  const helm = (grow: number): Pt[] => [
    pt(x - headR - grow * 0.3, y - 2.4),
    pt(x - headR + 1 - grow, y - 8.4),
    pt(x - 4.2 - grow, y - headR - 1.4 - grow),
    pt(x + 4.2 + grow, y - headR - 1.4 - grow),
    pt(x + headR - 1 + grow, y - 8.4),
    pt(x + headR + grow * 0.3, y - 2.4),
    pt(x + 8 + grow * 0.6, y + 6),
    pt(x + 3.4 + grow, y + 8.8 + grow),
    pt(x - 3.4 - grow, y + 8.8 + grow),
    pt(x - 8 - grow * 0.6, y + 6),
  ];
  poly(ctx, helm(0.9), dark);
  poly(ctx, helm(0), metal);
  poly(
    ctx,
    [pt(x - headR + 2.2, y - 8), pt(x - 3.8, y - headR + 1), pt(x - 2.4, y + 4), pt(x - headR + 1.6, y + 4.6)],
    light,
    0.22,
  );
  ell(ctx, x + 4.6, y + 4.4, 3.4, 3, dark, 0.22);
  // Crown ridge and a rivet row.
  seg(ctx, [pt(x - 4.6, y - headR - 0.8), pt(x + 4.6, y - headR - 0.8)], 1.1, light, 0.4);
  for (const dx of [-6.4, 6.4]) ell(ctx, x + dx, y - 6, 0.6, 0.6, pal.trim, 0.7);

  if (f.back) {
    // Back plate: centre seam, rivets and the neck guard.
    seg(ctx, [pt(x, y - headR + 1), pt(x, y + headR - 1)], 1.1, dark, 0.7);
    for (const yy of [y - 4, y + 4]) {
      for (const dx of [-5, 5]) ell(ctx, x + dx, yy, 0.6, 0.6, pal.trim, 0.7);
    }
    rr(ctx, x - 6.4, y + headR - 1.4, 12.8, 2.2, 1, dark, 0.8);
  } else if (f.side) {
    // Profile: the face is a flat plane of the helmet with the vision slit cut
    // into it, so nothing protrudes past the skull.
    const faceX = x + headR - 0.6;
    poly(
      ctx,
      [pt(x - 1, y - 7.4), pt(faceX, y - 6.6), pt(faceX + 0.4, y + 5.4), pt(x - 1, y + 8.2)],
      metal,
    );
    // Vision slit runs to the front edge of the helmet.
    rr(ctx, x - 0.6, y - 1.8, headR + 0.2, 3.8, 1.6, dark);
    rr(ctx, x + 0.4, y - 1, headR - 0.4, 2.4, 1.1, 0x0b0e14);
    ell(ctx, x + 4.2, y + 0.2, 1.7, 1.2, pal.glow);
    ell(ctx, x + 4.2, y + 0.2, 3.2, 2.2, pal.glow, 0.14);
    // Brow band and a single chin ridge, no mouth-like holes.
    seg(ctx, [pt(x - 0.4, y - 6.4), pt(faceX, y - 5.8)], 1.4, light, 0.55);
    seg(ctx, [pt(x - 0.6, y + 4.6), pt(faceX, y + 4)], 1.1, dark, 0.55);
  } else {
    // Face plate: one continuous vision slit, a chin ridge and cheek guards.
    rr(ctx, x - headR + 0.4, y - 4.4, headR * 2 - 0.8, 3, 1.4, light, 0.45);
    rr(ctx, x - headR + 0.6, y - 1.8, headR * 2 - 1.2, 4.6, 2.1, dark);
    rr(ctx, x - headR + 1.4, y - 1, headR * 2 - 2.8, 3, 1.5, 0x0b0e14);
    // Eyes glow inside the slit, not two separate holes.
    for (const dx of [-3.2, 3.2]) {
      ell(ctx, x + dx, y + 0.5, 1.3, 1, pal.glow);
      ell(ctx, x + dx, y + 0.5, 2.6, 1.9, pal.glow, 0.13);
    }
    // Chin ridge and cheek guards.
    rr(ctx, x - 1, y + 1.6, 2, 6, 0.8, light);
    rr(ctx, x - headR + 1, y + 3, headR * 2 - 2, 4.8, 2.3, metal);
    seg(ctx, [pt(x, y + 3.6), pt(x, y + 7.4)], 0.7, dark, 0.5);
    for (const dx of [-5, -3, 3, 5]) ell(ctx, x + dx, y + 5.8, 0.45, 0.45, 0x0b0e14, 0.6);
  }

  // Horsehair crest, swept back in profile.
  const sweep = (f.side ? -1.6 : 0) + f.lean * 0.5;
  taper(ctx, pt(x, y - headR + 0.6), 2.6, pt(x - 1 + sweep, y - headR - 5.6), 1.9, pal.classColor);
  taper(ctx, pt(x - 1 + sweep, y - headR - 5.6), 1.9, pt(x - 4 + sweep * 1.6, y - headR - 8.6), 1.1, pal.classColor);
  seg(ctx, [pt(x - 0.4, y - headR + 0.2), pt(x - 1.4 + sweep, y - headR - 7.4)], 0.9, lighten(pal.classColor, 0.36), 0.65);
  // Crest socket.
  rr(ctx, x - 2.4, y - headR - 0.4, 4.8, 2.2, 1, pal.trimDark);
}
