import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({ default: {} }));

import {
  GUARDIAN_CELL,
  GUARDIAN_COLS,
  GUARDIAN_FRAME_COUNT,
  GUARDIAN_ROWS,
  GUARDIAN_TEXTURE_SIZE,
  bakeGuardianFrames,
  guardianKey,
  guardianKeys,
  guardianSheetFrame,
} from '../src/art/guardian';

interface Bitmap {
  width: number;
  height: number;
  data: Uint8Array;
}

/** Dependency-free RGBA PNG reader for the 8-bit images we ship. */
function decodePng(buf: Buffer): Bitmap {
  expect([...buf.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  let pos = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idat: Buffer[] = [];
  while (pos < buf.length) {
    const length = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + length);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8]!;
      colorType = data[9]!;
    } else if (type === 'IDAT') {
      idat.push(data);
    }
    pos += 12 + length;
  }
  expect(bitDepth).toBe(8);
  expect(colorType).toBe(6);

  const raw = inflateSync(Buffer.concat(idat));
  const bpp = 4;
  const stride = width * bpp;
  const out = new Uint8Array(width * height * bpp);
  let prev = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    const start = y * (stride + 1);
    const filter = raw[start]!;
    const row = raw.subarray(start + 1, start + 1 + stride);
    const cur = new Uint8Array(stride);
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? cur[i - bpp]! : 0;
      const b = prev[i]!;
      const c = i >= bpp ? prev[i - bpp]! : 0;
      let value = row[i]!;
      if (filter === 1) value += a;
      else if (filter === 2) value += b;
      else if (filter === 3) value += (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        value += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[i] = value & 0xff;
    }
    out.set(cur, y * stride);
    prev = cur;
  }
  return { width, height, data: out };
}

const sheet = decodePng(readFileSync(new URL('../public/art/guardian-sheet.png', import.meta.url)));

function alphaAt(x: number, y: number): number {
  return sheet.data[(y * sheet.width + x) * 4 + 3]!;
}

function cellBounds(row: number, col: number) {
  const x0 = col * GUARDIAN_CELL;
  const y0 = row * GUARDIAN_CELL;
  let minX = GUARDIAN_CELL;
  let minY = GUARDIAN_CELL;
  let maxX = -1;
  let maxY = -1;
  let opaque = 0;
  for (let y = 0; y < GUARDIAN_CELL; y++) {
    for (let x = 0; x < GUARDIAN_CELL; x++) {
      if (alphaAt(x0 + x, y0 + y) > 16) {
        opaque++;
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    }
  }
  return { minX, minY, maxX, maxY, opaque };
}

/** Opaque pixels sitting on the four outer columns/rows of a cell. */
function edgeFill(row: number, col: number): number {
  const x0 = col * GUARDIAN_CELL;
  const y0 = row * GUARDIAN_CELL;
  let count = 0;
  for (let i = 0; i < GUARDIAN_CELL; i++) {
    if (alphaAt(x0, y0 + i) > 16) count++;
    if (alphaAt(x0 + GUARDIAN_CELL - 1, y0 + i) > 16) count++;
    if (alphaAt(x0 + i, y0) > 16) count++;
    if (alphaAt(x0 + i, y0 + GUARDIAN_CELL - 1) > 16) count++;
  }
  return count;
}

function magentaCount(): number {  let count = 0;
  for (let i = 0; i < sheet.data.length; i += 4) {
    const r = sheet.data[i]!;
    const g = sheet.data[i + 1]!;
    const b = sheet.data[i + 2]!;
    if (sheet.data[i + 3] === 0) continue;
    if (r > 70 && b > 80 && b > r * 0.8 && g < 0.72 * Math.min(r, b) && r > g + 30 && b > g + 30) count++;
  }
  return count;
}

describe('guardian sprite sheet asset', () => {
  it('ships an 8 × 3 grid of 128 px cells', () => {
    expect(sheet.width).toBe(GUARDIAN_COLS * GUARDIAN_CELL);
    expect(sheet.height).toBe(GUARDIAN_ROWS * GUARDIAN_CELL);
    expect(GUARDIAN_FRAME_COUNT).toBe(24);
  });

  it('has a full figure in every frame', () => {
    for (let row = 0; row < GUARDIAN_ROWS; row++) {
      for (let col = 0; col < GUARDIAN_COLS; col++) {
        const cell = cellBounds(row, col);
        expect(cell.opaque, `r${row}c${col}`).toBeGreaterThan(2500);
        // One shared scale, so no frame may leave its cell. A silhouette may
        // graze an edge by a pixel, but a cut-off limb would fill the whole edge.
        expect(edgeFill(row, col), `r${row}c${col} edge`).toBeLessThan(8);
        expect(cell.minX, `r${row}c${col} left`).toBeGreaterThanOrEqual(0);
        expect(cell.maxX, `r${row}c${col} right`).toBeLessThanOrEqual(GUARDIAN_CELL - 1);
        expect(cell.minY, `r${row}c${col} top`).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('stands every frame on the same feet baseline', () => {
    // The renderer anchors the sheet so this baseline lands on the shadow.
    for (let row = 0; row < GUARDIAN_ROWS; row++) {
      for (let col = 0; col < GUARDIAN_COLS; col++) {
        const cell = cellBounds(row, col);
        expect(cell.maxY, `r${row}c${col}`).toBeGreaterThanOrEqual(114);
        expect(cell.maxY, `r${row}c${col}`).toBeLessThanOrEqual(124);
        const height = cell.maxY - cell.minY + 1;
        expect(height, `r${row}c${col} height`).toBeGreaterThan(90);
        expect(height, `r${row}c${col} height`).toBeLessThanOrEqual(114);
      }
    }
  });

  it('carries no magenta fringe from the cutout', () => {
    expect(magentaCount()).toBe(0);
  });

  it('currently reuses the front row for the side direction', () => {
    // The supplied art has no right-facing profile yet, so row 2 is a copy of
    // row 0. Replace the row and delete this test when a real side row lands.
    for (let col = 0; col < GUARDIAN_COLS; col++) {
      const front = cellBounds(0, col);
      const side = cellBounds(2, col);
      expect(Math.abs(front.maxY - side.maxY), `c${col} baseline`).toBeLessThanOrEqual(4);
      expect(Math.abs(front.opaque - side.opaque) / front.opaque, `c${col} fill`).toBeLessThan(0.15);
    }
  });
});

describe('guardian frame mapping', () => {
  it('lays rows out as front, back, side and columns as idle→dash', () => {
    expect(guardianSheetFrame('down', 'idle', 0)).toBe(0);
    expect(guardianSheetFrame('down', 'idle', 1)).toBe(1);
    expect(guardianSheetFrame('down', 'walk', 0)).toBe(2);
    expect(guardianSheetFrame('down', 'walk', 3)).toBe(5);
    expect(guardianSheetFrame('down', 'attack', 0)).toBe(6);
    expect(guardianSheetFrame('down', 'dash', 0)).toBe(7);
    expect(guardianSheetFrame('up', 'idle', 0)).toBe(8);
    expect(guardianSheetFrame('side', 'walk', 2)).toBe(20);
  });

  it('names one baked 64 px texture per animation frame', () => {
    const keys = guardianKeys();
    expect(keys).toHaveLength(24);
    expect(new Set(keys).size).toBe(24);
    expect(keys).toContain(guardianKey('side', 'dash', 0));
  });
});

interface FakeTexture {
  width: number;
  height: number;
  draws: number[];
}

function fakeScene() {
  const baked = new Map<string, FakeTexture>();
  return {
    baked,
    textures: {
      exists: (key: string) => key === 'guardian' || baked.has(key),
      get: () => ({ getSourceImage: () => ({ width: 1024, height: 384 }) }),
      createCanvas: (key: string, width: number, height: number) => {
        const record: FakeTexture = { width, height, draws: [] };
        baked.set(key, record);
        return {
          getContext: () => ({
            imageSmoothingEnabled: false,
            clearRect: () => undefined,
            drawImage: (_src: unknown, sx: number, sy: number) => record.draws.push(sx, sy),
          }),
          refresh: () => undefined,
        };
      },
    },
  };
}

describe('guardian texture bake', () => {
  it('forges 24 game-sized frames from the sheet', () => {
    const scene = fakeScene();
    expect(bakeGuardianFrames(scene as never)).toBe(24);
    expect(scene.baked.size).toBe(24);
    for (const [key, tex] of scene.baked) {
      expect(tex.width, key).toBe(GUARDIAN_TEXTURE_SIZE);
      expect(tex.height, key).toBe(GUARDIAN_TEXTURE_SIZE);
      expect(tex.draws, key).toHaveLength(2);
    }
    const back = scene.baked.get(guardianKey('up', 'idle', 0))!;
    expect(back.draws).toEqual([0, GUARDIAN_CELL]);
  });

  it('reuses the frames on a second call', () => {
    const scene = fakeScene();
    expect(bakeGuardianFrames(scene as never)).toBe(24);
    expect(bakeGuardianFrames(scene as never)).toBe(24);
    expect(scene.baked.size).toBe(24);
  });

  it('reports a missing sheet instead of throwing', () => {
    const scene = fakeScene();
    (scene.textures as { exists: (key: string) => boolean }).exists = () => false;
    expect(bakeGuardianFrames(scene as never)).toBe(0);
  });
});
