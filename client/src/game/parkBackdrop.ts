import Phaser from 'phaser';
import { TILE_SIZE, Tile, type MapDef } from '@shared';

/**
 * Bright, dependency-free park backdrop.
 *
 * The real arena art is a runtime-rasterized SVG. Some Android WebViews fail to
 * rasterize a texture that large (or hand back a fully black one), which used
 * to leave the Park as a dark screen. This draws the same layout from the tile
 * grid with plain Graphics, so the fallback is always visible and still reads
 * as a park: grass, paths, ponds, hedges and trees.
 */

const C = {
  grass: 0x9cc785,
  grassLight: 0xa8cf8e,
  grassMid: 0x8fbf77,
  grassDark: 0x6fa05c,
  foliage: 0x4f7a45,
  foliageLight: 0x6fa05c,
  outline: 0x2f4a33,
  path: 0xe8d9b0,
  pathEdge: 0xc9b68a,
  water: 0x4fb3c4,
  waterLight: 0x7fd1d9,
  waterDeep: 0x2f8fa6,
  stone: 0xc9c3b6,
  stoneShade: 0x9a9488,
  wood: 0xc08a5a,
  woodDark: 0x8a5f3a,
  flowerPink: 0xf2a6b8,
  flowerGold: 0xf6d365,
  flowerLilac: 0xb79ce8,
  lava: 0xd6532f,
  lavaDark: 0x8a2f1f,
  spike: 0x9a9488,
  pad: 0x7fd1d9,
  teleport: 0xb79ce8,
} as const;

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Bounding boxes of every connected run of one tile type. */
function blobs(map: MapDef, kind: number): Rect[] {
  const { width, height, tiles } = map;
  const seen = new Uint8Array(width * height);
  const out: Rect[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const start = y * width + x;
      if (seen[start] || tiles[start] !== kind) continue;
      seen[start] = 1;
      const stack = [start];
      let minX = x;
      let maxX = x;
      let minY = y;
      let maxY = y;
      while (stack.length > 0) {
        const i = stack.pop()!;
        const ix = i % width;
        const iy = (i / width) | 0;
        if (ix < minX) minX = ix;
        if (ix > maxX) maxX = ix;
        if (iy < minY) minY = iy;
        if (iy > maxY) maxY = iy;
        const near = [
          [ix - 1, iy],
          [ix + 1, iy],
          [ix, iy - 1],
          [ix, iy + 1],
        ] as const;
        for (const [nx, ny] of near) {
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const k = ny * width + nx;
          if (seen[k] || tiles[k] !== kind) continue;
          seen[k] = 1;
          stack.push(k);
        }
      }
      out.push({
        x: minX * TILE_SIZE,
        y: minY * TILE_SIZE,
        w: (maxX - minX + 1) * TILE_SIZE,
        h: (maxY - minY + 1) * TILE_SIZE,
      });
    }
  }
  return out;
}

function drawTree(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  g.fillStyle(C.outline, 0.18);
  g.fillEllipse(x + 5, y + 9, 40, 16);
  g.fillStyle(C.woodDark, 1);
  g.fillRect(x - 3, y - 2, 6, 14);
  g.fillStyle(C.foliage, 1);
  g.fillCircle(x, y - 4, 15);
  g.fillStyle(C.foliageLight, 1);
  g.fillCircle(x - 4, y - 8, 10);
  g.fillStyle(C.grassLight, 0.5);
  g.fillCircle(x - 7, y - 12, 4);
}

function drawHedge(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  g.fillStyle(C.outline, 0.22);
  g.fillRoundedRect(x - 17, y - 12, 38, 30, 8);
  g.fillStyle(C.foliage, 1);
  g.fillRoundedRect(x - 16, y - 15, 32, 28, 7);
  g.fillStyle(C.foliageLight, 0.9);
  g.fillRoundedRect(x - 13, y - 13, 26, 9, 5);
}

function drawBush(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  g.fillStyle(C.outline, 0.16);
  g.fillEllipse(x + 3, y + 8, 34, 12);
  g.fillStyle(C.foliage, 1);
  g.fillCircle(x - 7, y, 9);
  g.fillCircle(x + 7, y, 9);
  g.fillCircle(x, y - 6, 11);
  g.fillStyle(C.foliageLight, 1);
  g.fillCircle(x - 2, y - 8, 6);
}

export function drawParkBackdrop(
  scene: Phaser.Scene,
  map: MapDef,
): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics().setDepth(0);
  const w = map.width * TILE_SIZE;
  const h = map.height * TILE_SIZE;
  const { width, height, tiles } = map;

  // Grass base with a few broad, deterministic tone patches. Solid fills keep
  // the fallback working on the Canvas renderer too.
  g.fillStyle(C.grass, 1);
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    const x = (i * 613 + 97) % w;
    const y = (i * 977 + 41) % h;
    g.fillStyle(i % 2 === 0 ? C.grassLight : C.grassMid, 0.4);
    g.fillEllipse(x, y, 150 + (i % 5) * 45, 90 + (i % 4) * 35);
  }

  // The plaza and its cross paths.
  g.fillStyle(C.path, 1);
  g.fillRect(0, 16 * TILE_SIZE, w, 4 * TILE_SIZE);
  g.fillRect(22 * TILE_SIZE, 0, 4 * TILE_SIZE, h);
  g.fillRoundedRect(15 * TILE_SIZE, 13 * TILE_SIZE, 18 * TILE_SIZE, 6 * TILE_SIZE, 18);
  g.fillStyle(C.pathEdge, 1);
  g.fillRect(0, 16 * TILE_SIZE, w, 3);
  g.fillRect(0, 20 * TILE_SIZE - 3, w, 3);
  g.fillRect(22 * TILE_SIZE, 0, 3, h);
  g.fillRect(26 * TILE_SIZE - 3, 0, 3, h);

  // Ponds from the connected water tiles.
  for (const b of blobs(map, Tile.Chasm)) {
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    g.fillStyle(C.outline, 0.18);
    g.fillEllipse(cx + 5, cy + 8, b.w + 24, b.h + 18);
    g.fillStyle(C.waterDeep, 1);
    g.fillEllipse(cx, cy, b.w + 16, b.h + 12);
    g.fillStyle(C.water, 1);
    g.fillEllipse(cx, cy, b.w + 2, b.h - 2);
    g.fillStyle(C.waterLight, 0.75);
    g.fillEllipse(cx - 10, cy - 8, b.w * 0.55, b.h * 0.45);
    g.lineStyle(2, 0xffffff, 0.35);
    g.strokeEllipse(cx - 6, cy - 4, b.w * 0.32, b.h * 0.24);
  }

  // Center bandstand ring: a marker for the power-crate drop, not a solid prop.
  g.fillStyle(C.stone, 0.55);
  g.fillCircle(w / 2, h / 2, 104);
  g.fillStyle(C.stoneShade, 0.45);
  g.fillCircle(w / 2, h / 2, 78);
  g.fillStyle(C.path, 0.8);
  g.fillCircle(w / 2, h / 2, 54);

  // Hedges and trees from the solid tiles. The outer border is one continuous
  // hedge; interior walls become trees or clipped hedges.
  const wallAt = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < width && y < height && tiles[y * width + x] === Tile.Wall;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const t = tiles[y * width + x];
      const cx = x * TILE_SIZE + TILE_SIZE / 2;
      const cy = y * TILE_SIZE + TILE_SIZE / 2;
      if (t === Tile.Wall) {
        const near =
          (wallAt(x - 1, y) ? 1 : 0) +
          (wallAt(x + 1, y) ? 1 : 0) +
          (wallAt(x, y - 1) ? 1 : 0) +
          (wallAt(x, y + 1) ? 1 : 0);
        if (near <= 2) drawTree(g, cx, cy);
        else drawHedge(g, cx, cy);
      } else if (t === Tile.Bush) {
        drawBush(g, cx, cy);
      } else if (t === Tile.Lava) {
        g.fillStyle(C.lavaDark, 1);
        g.fillEllipse(cx, cy, TILE_SIZE + 10, TILE_SIZE + 10);
        g.fillStyle(C.lava, 1);
        g.fillEllipse(cx, cy, TILE_SIZE - 2, TILE_SIZE - 4);
        g.fillStyle(0xffc94a, 0.7);
        g.fillCircle(cx - 3, cy - 2, 4);
      } else if (t === Tile.Spike) {
        g.fillStyle(C.stoneShade, 1);
        g.fillTriangle(cx - 11, cy + 9, cx, cy - 11, cx + 11, cy + 9);
        g.fillStyle(C.stone, 1);
        g.fillTriangle(cx - 6, cy + 6, cx, cy - 6, cx + 6, cy + 6);
      } else if (t === Tile.Pad) {
        g.fillStyle(C.pad, 0.45);
        g.fillCircle(cx, cy, 15);
        g.fillStyle(0xffffff, 0.65);
        g.fillCircle(cx, cy, 6);
      } else if (t === Tile.Teleport) {
        g.fillStyle(C.teleport, 0.45);
        g.fillCircle(cx, cy, 15);
        g.lineStyle(2, 0xffffff, 0.55);
        g.strokeCircle(cx, cy, 9);
      }
    }
  }

  // Continuous hedge border.
  g.fillStyle(C.foliage, 1);
  g.fillRect(0, 0, w, TILE_SIZE);
  g.fillRect(0, h - TILE_SIZE, w, TILE_SIZE);
  g.fillRect(0, 0, TILE_SIZE, h);
  g.fillRect(w - TILE_SIZE, 0, TILE_SIZE, h);
  g.fillStyle(C.foliageLight, 0.5);
  g.fillRect(TILE_SIZE, TILE_SIZE, w - 2 * TILE_SIZE, 5);
  g.fillRect(TILE_SIZE, h - TILE_SIZE - 5, w - 2 * TILE_SIZE, 5);
  g.fillRect(TILE_SIZE, TILE_SIZE, 5, h - 2 * TILE_SIZE);
  g.fillRect(w - TILE_SIZE - 5, TILE_SIZE, 5, h - 2 * TILE_SIZE);

  // Flower dots on open grass.
  const flowerColors = [C.flowerPink, C.flowerGold, C.flowerLilac];
  for (let i = 0; i < 44; i++) {
    const tx = (i * 13 + 5) % width;
    const ty = (i * 29 + 7) % height;
    if (tiles[ty * width + tx] !== Tile.Floor) continue;
    const x = tx * TILE_SIZE + TILE_SIZE / 2;
    const y = ty * TILE_SIZE + TILE_SIZE / 2;
    g.fillStyle(flowerColors[i % flowerColors.length]!, 0.9);
    g.fillCircle(x - 4, y, 2.5);
    g.fillCircle(x + 4, y + 2, 2.5);
    g.fillCircle(x, y - 3, 2.5);
  }

  return g;
}
