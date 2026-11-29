import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Img, encodePng, drawText, type RGBA } from './png';

/**
 * Generates the Android launcher icon, adaptive foreground and splash screens
 * from one vector-ish description. Run with: node tools/run.mjs tsx tools/brand.ts
 */

const OUT = 'android/app/src/main/res';

const hex = (n: number, a = 255): RGBA => [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff, a];

const VOID = hex(0x0b0e14);
const INK = hex(0x151a24);
const SLATE = hex(0x222a38);
const GOLD = hex(0xffc94a);
const GOLD_DARK = hex(0xb98a20);
const BONE = hex(0xd7dee8);
const WHITE = hex(0xf7faff);
const EMBER = hex(0xff7a2f);
const LAVA = hex(0xff3d1f);
const STEEL = hex(0x6b7a91);

/** Even-odd polygon fill in normalised 0..1 space. */
function poly(img: Img, pts: [number, number][], c: RGBA): void {
  const xs = pts.map((p) => p[0] * img.w);
  const ys = pts.map((p) => p[1] * img.h);
  const minY = Math.max(0, Math.floor(Math.min(...ys)));
  const maxY = Math.min(img.h - 1, Math.ceil(Math.max(...ys)));
  for (let y = minY; y <= maxY; y++) {
    const cy = y + 0.5;
    const hits: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const j = (i + 1) % pts.length;
      if (ys[i]! > cy !== ys[j]! > cy) {
        hits.push(xs[i]! + ((cy - ys[i]!) / (ys[j]! - ys[i]!)) * (xs[j]! - xs[i]!));
      }
    }
    hits.sort((a, b) => a - b);
    for (let k = 0; k + 1 < hits.length; k += 2) {
      const from = Math.max(0, Math.ceil(hits[k]! - 0.5));
      const to = Math.min(img.w - 1, Math.floor(hits[k + 1]! - 0.5));
      for (let x = from; x <= to; x++) img.pixel(x, y, c);
    }
  }
}

function ellipse(img: Img, cx: number, cy: number, rx: number, ry: number, c: RGBA): void {
  const x0 = Math.max(0, Math.floor((cx - rx) * img.w));
  const x1 = Math.min(img.w - 1, Math.ceil((cx + rx) * img.w));
  const y0 = Math.max(0, Math.floor((cy - ry) * img.h));
  const y1 = Math.min(img.h - 1, Math.ceil((cy + ry) * img.h));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = (x + 0.5) / img.w - cx;
      const dy = (y + 0.5) / img.h - cy;
      if ((dx / rx) ** 2 + (dy / ry) ** 2 <= 1) img.pixel(x, y, c);
    }
  }
}

const SHIELD: [number, number][] = [
  [0.5, 0.06],
  [0.84, 0.2],
  [0.84, 0.5],
  [0.76, 0.72],
  [0.5, 0.94],
  [0.24, 0.72],
  [0.16, 0.5],
  [0.16, 0.2],
];

function inset(pts: [number, number][], amount: number): [number, number][] {
  return pts.map(([x, y]) => [0.5 + (x - 0.5) * amount, 0.5 + (y - 0.5) * amount]);
}

/** Knight helmet badge: gold shield, bone helm, ember plume. */
function drawMark(img: Img, scale: number, cx = 0.5, cy = 0.5): void {
  const tf = (pts: [number, number][]): [number, number][] =>
    pts.map(([x, y]) => [cx + (x - 0.5) * scale, cy + (y - 0.5) * scale]);

  poly(img, tf(SHIELD), GOLD_DARK);
  poly(img, tf(inset(SHIELD, 0.9)), GOLD);
  poly(img, tf(inset(SHIELD, 0.8)), SLATE);

  const plume: [number, number][] = [
    [0.5, 0.24],
    [0.57, 0.13],
    [0.71, 0.09],
    [0.77, 0.15],
    [0.68, 0.2],
    [0.61, 0.29],
  ];
  poly(img, tf(plume), EMBER);
  poly(img, tf(plume.slice(0, 4)), LAVA);

  // Helmet dome + cheeks.
  ellipse(img, cx, cy - 0.1 * scale, 0.19 * scale, 0.18 * scale, BONE);
  poly(
    img,
    tf([
      [0.34, 0.42],
      [0.66, 0.42],
      [0.61, 0.6],
      [0.5, 0.65],
      [0.39, 0.6],
    ]),
    BONE,
  );
  // Brow highlight.
  ellipse(img, cx - 0.06 * scale, cy - 0.17 * scale, 0.07 * scale, 0.045 * scale, WHITE);

  // Visor slot with a nose guard.
  poly(
    img,
    tf([
      [0.33, 0.405],
      [0.67, 0.405],
      [0.67, 0.49],
      [0.33, 0.49],
    ]),
    VOID,
  );
  poly(
    img,
    tf([
      [0.485, 0.38],
      [0.515, 0.38],
      [0.515, 0.58],
      [0.485, 0.58],
    ]),
    BONE,
  );
  // Breathing holes.
  for (let i = 0; i < 3; i++) {
    const y = 0.52 + i * 0.04;
    poly(img, tf([[0.44, y], [0.47, y], [0.47, y + 0.018], [0.44, y + 0.018]]), VOID);
    poly(img, tf([[0.53, y], [0.56, y], [0.56, y + 0.018], [0.53, y + 0.018]]), VOID);
  }
}

function background(img: Img): void {
  for (let y = 0; y < img.h; y++) {
    for (let x = 0; x < img.w; x++) {
      const dx = x / img.w - 0.5;
      const dy = y / img.h - 0.5;
      const d = Math.min(1, Math.sqrt(dx * dx + dy * dy) / 0.72);
      const t = 1 - d;
      const r = Math.round(INK[0] + (SLATE[0] - INK[0]) * t * 0.8);
      const g = Math.round(INK[1] + (SLATE[1] - INK[1]) * t * 0.8);
      const b = Math.round(INK[2] + (SLATE[2] - INK[2]) * t * 0.8);
      img.pixel(x, y, [r, g, b, 255]);
    }
  }
}

/** Box-filter downscale so small mipmaps stay clean. */
function resize(src: Img, w: number, h = w): Img {
  const out = new Img(w, h);
  const sx = src.w / w;
  const sy = src.h / h;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      let n = 0;
      const x0 = Math.floor(x * sx);
      const x1 = Math.min(src.w, Math.ceil((x + 1) * sx));
      const y0 = Math.floor(y * sy);
      const y1 = Math.min(src.h, Math.ceil((y + 1) * sy));
      for (let yy = y0; yy < y1; yy++) {
        for (let xx = x0; xx < x1; xx++) {
          const i = (yy * src.w + xx) * 4;
          const al = src.data[i + 3]! / 255;
          r += src.data[i]! * al;
          g += src.data[i + 1]! * al;
          b += src.data[i + 2]! * al;
          a += al;
          n++;
        }
      }
      if (n === 0) continue;
      const al = a / n;
      out.data[(y * w + x) * 4] = al > 0 ? Math.round(r / a) : 0;
      out.data[(y * w + x) * 4 + 1] = al > 0 ? Math.round(g / a) : 0;
      out.data[(y * w + x) * 4 + 2] = al > 0 ? Math.round(b / a) : 0;
      out.data[(y * w + x) * 4 + 3] = Math.round(al * 255);
    }
  }
  return out;
}

function save(path: string, img: Img): void {
  const full = join(OUT, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, encodePng(img.w, img.h, img.data));
  console.log(`wrote ${full} (${img.w}x${img.h})`);
}

const DENSITIES: [string, number][] = [
  ['mdpi', 1],
  ['hdpi', 1.5],
  ['xhdpi', 2],
  ['xxhdpi', 3],
  ['xxxhdpi', 4],
];

function icon(size: number, adaptive: boolean): Img {
  const img = new Img(size, size);
  if (!adaptive) background(img);
  drawMark(img, adaptive ? 0.62 : 0.86);
  return img;
}

for (const [density, mult] of DENSITIES) {
  const legacy = Math.round(48 * mult);
  save(`mipmap-${density}/ic_launcher.png`, resize(icon(legacy * 8, false), legacy));
  save(`mipmap-${density}/ic_launcher_round.png`, resize(icon(legacy * 8, false), legacy));
  const fg = Math.round(108 * mult);
  save(`mipmap-${density}/ic_launcher_foreground.png`, resize(icon(fg * 6, true), fg));
}

function splash(w: number, h: number): Img {
  const img = new Img(w, h);
  img.fill(VOID);
  // Soft gold glow behind the badge (additive, no hard edge).
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (x / w - 0.5) / 0.3;
      const dy = (y / h - 0.45) / 0.34;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d >= 1) continue;
      const t = (1 - d) ** 2 * 0.16;
      const i = (y * w + x) * 4;
      img.data[i] = Math.min(255, img.data[i]! + 255 * t);
      img.data[i + 1] = Math.min(255, img.data[i + 1]! + 201 * t);
      img.data[i + 2] = Math.min(255, img.data[i + 2]! + 74 * t);
    }
  }

  const size = Math.round(Math.min(w, h) * 0.44);
  const mark = new Img(size, size);
  drawMark(mark, 0.96);
  const ox = Math.round((w - size) / 2);
  const oy = Math.round(h * 0.44 - size / 2);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const a = mark.data[i + 3]! / 255;
      if (a === 0) continue;
      const d = ((oy + y) * w + ox + x) * 4;
      for (let c = 0; c < 3; c++) {
        img.data[d + c] = Math.round(mark.data[i + c]! * a + img.data[d + c]! * (1 - a));
      }
    }
  }

  const px = Math.max(2, Math.round(h / 150));
  const title = 'MINIKNIGHTS';
  const tw = (title.length * 6 - 1) * px;
  drawText(img, title, Math.round((w - tw) / 2), Math.round(h * 0.44 + size * 0.62), px, WHITE);
  if (h >= 400) {
    const sub = 'LAN ARENA';
    const spx = Math.max(1, Math.round(px * 0.7));
    const sw = (sub.length * 6 - 1) * spx;
    drawText(img, sub, Math.round((w - sw) / 2), Math.round(h * 0.44 + size * 0.62) + px * 10, spx, STEEL);
  }
  return img;
}

const SPLASHES: [string, number, number][] = [
  ['drawable/splash.png', 480, 320],
  ['drawable-land-mdpi/splash.png', 480, 320],
  ['drawable-land-hdpi/splash.png', 800, 480],
  ['drawable-land-xhdpi/splash.png', 1280, 720],
  ['drawable-land-xxhdpi/splash.png', 1600, 960],
  ['drawable-land-xxxhdpi/splash.png', 1920, 1280],
  ['drawable-port-mdpi/splash.png', 320, 480],
  ['drawable-port-hdpi/splash.png', 480, 800],
  ['drawable-port-xhdpi/splash.png', 720, 1280],
  ['drawable-port-xxhdpi/splash.png', 960, 1600],
  ['drawable-port-xxxhdpi/splash.png', 1280, 1920],
];

for (const [path, w, h] of SPLASHES) save(path, splash(w, h));
