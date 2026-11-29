/**
 * Tiny procedural QR encoder (byte mode, ECC level L, versions 1-10).
 * No image assets, no dependencies: the host screen draws these modules.
 * Follows ISO/IEC 18004; verified against a reference encoder in the tests.
 */

export interface QrCode {
  version: number;
  size: number;
  mask: number;
  /** modules[row][col], true = dark. */
  modules: boolean[][];
}

interface VersionSpec {
  version: number;
  dataCodewords: number;
  eccPerBlock: number;
  blocks: number[];
}

const VERSIONS: VersionSpec[] = [
  { version: 1, dataCodewords: 19, eccPerBlock: 7, blocks: [19] },
  { version: 2, dataCodewords: 34, eccPerBlock: 10, blocks: [34] },
  { version: 3, dataCodewords: 55, eccPerBlock: 15, blocks: [55] },
  { version: 4, dataCodewords: 80, eccPerBlock: 20, blocks: [80] },
  { version: 5, dataCodewords: 108, eccPerBlock: 26, blocks: [108] },
  { version: 6, dataCodewords: 136, eccPerBlock: 18, blocks: [68, 68] },
  { version: 7, dataCodewords: 156, eccPerBlock: 20, blocks: [78, 78] },
  { version: 8, dataCodewords: 194, eccPerBlock: 24, blocks: [97, 97] },
  { version: 9, dataCodewords: 232, eccPerBlock: 30, blocks: [116, 116] },
  { version: 10, dataCodewords: 274, eccPerBlock: 18, blocks: [68, 68, 69, 69] },
];

const ALIGN: number[][] = [
  [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
  [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50],
];

const ECC_L_FORMAT_BITS = 1;

// --- GF(256) arithmetic -----------------------------------------------------

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);

(function initTables(): void {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]!;
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return EXP[LOG[a]! + LOG[b]!]!;
}

function rsDivisor(degree: number): Uint8Array {
  const result = new Uint8Array(degree);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      result[j] = gfMul(result[j]!, root);
      if (j + 1 < degree) result[j] = result[j]! ^ result[j + 1]!;
    }
    root = gfMul(root, 0x02);
  }
  return result;
}

function rsRemainder(data: number[], divisor: Uint8Array): Uint8Array {
  const result = new Uint8Array(divisor.length);
  for (const b of data) {
    const factor = b ^ result[0]!;
    result.copyWithin(0, 1);
    result[result.length - 1] = 0;
    for (let i = 0; i < result.length; i++) result[i] = result[i]! ^ gfMul(divisor[i]!, factor);
  }
  return result;
}

/** Exposed for tests: ECC codewords for one block. */
export function qrEcc(data: number[], degree: number): number[] {
  return Array.from(rsRemainder(data, rsDivisor(degree)));
}

// --- Data encoding ----------------------------------------------------------

function utf8Bytes(text: string): number[] {
  const out: number[] = [];
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp < 0x80) out.push(cp);
    else if (cp < 0x800) out.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
    else if (cp < 0x10000) out.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
    else out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
  }
  return out;
}

class BitBuffer {
  bits: number[] = [];

  push(value: number, len: number): void {
    for (let i = len - 1; i >= 0; i--) this.bits.push((value >>> i) & 1);
  }

  get length(): number {
    return this.bits.length;
  }
}

function pickVersion(byteLen: number): VersionSpec {
  for (const spec of VERSIONS) {
    const countBits = spec.version < 10 ? 8 : 16;
    if (4 + countBits + byteLen * 8 <= spec.dataCodewords * 8) return spec;
  }
  throw new Error(`QR payload too long: ${byteLen} bytes (max 10-L)`);
}

function buildCodewords(text: string): { spec: VersionSpec; codewords: number[] } {
  const bytes = utf8Bytes(text);
  const spec = pickVersion(bytes.length);
  const buf = new BitBuffer();
  buf.push(0b0100, 4);
  buf.push(bytes.length, spec.version < 10 ? 8 : 16);
  for (const b of bytes) buf.push(b, 8);

  const capacity = spec.dataCodewords * 8;
  buf.push(0, Math.min(4, capacity - buf.length));
  while (buf.length % 8 !== 0) buf.push(0, 1);
  const data: number[] = [];
  for (let i = 0; i < buf.length; i += 8) {
    let v = 0;
    for (let j = 0; j < 8; j++) v = (v << 1) | (buf.bits[i + j] ?? 0);
    data.push(v);
  }
  for (let pad = 0; data.length < spec.dataCodewords; pad++) {
    data.push(pad % 2 === 0 ? 0xec : 0x11);
  }

  // Split into blocks, add ECC, then interleave.
  const dataBlocks: number[][] = [];
  const eccBlocks: number[][] = [];
  let offset = 0;
  for (const len of spec.blocks) {
    const block = data.slice(offset, offset + len);
    offset += len;
    dataBlocks.push(block);
    eccBlocks.push(qrEcc(block, spec.eccPerBlock));
  }
  const codewords: number[] = [];
  const maxData = Math.max(...spec.blocks);
  for (let i = 0; i < maxData; i++) {
    for (const block of dataBlocks) if (i < block.length) codewords.push(block[i]!);
  }
  for (let i = 0; i < spec.eccPerBlock; i++) {
    for (const block of eccBlocks) codewords.push(block[i]!);
  }
  return { spec, codewords };
}

// --- Matrix -----------------------------------------------------------------

type Grid = (boolean | null)[][];

function makeGrid(size: number): Grid {
  return Array.from({ length: size }, () => Array<boolean | null>(size).fill(null));
}

function placeFinders(grid: Grid, fn: boolean[][], size: number): void {
  const draw = (cx: number, cy: number): void => {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || y < 0 || x >= size || y >= size) continue;
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        const dark = dist !== 2 && dist !== 4;
        grid[y]![x] = dark;
        fn[y]![x] = true;
      }
    }
  };
  draw(3, 3);
  draw(size - 4, 3);
  draw(3, size - 4);
}

function placeAlignment(grid: Grid, fn: boolean[][], version: number, size: number): void {
  const pos = ALIGN[version - 1] ?? [];
  for (let i = 0; i < pos.length; i++) {
    for (let j = 0; j < pos.length; j++) {
      const last = pos.length - 1;
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) continue;
      const cx = pos[i]!;
      const cy = pos[j]!;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const x = cx + dx;
          const y = cy + dy;
          if (x < 0 || y < 0 || x >= size || y >= size) continue;
          grid[y]![x] = Math.max(Math.abs(dx), Math.abs(dy)) !== 1;
          fn[y]![x] = true;
        }
      }
    }
  }
}

function placeTimingAndFormat(grid: Grid, fn: boolean[][], size: number, version: number, mask: number): void {
  for (let i = 0; i < size; i++) {
    const dark = i % 2 === 0;
    if (grid[i]![6] === null) {
      grid[i]![6] = dark;
      fn[i]![6] = true;
    }
    if (grid[6]![i] === null) {
      grid[6]![i] = dark;
      fn[6]![i] = true;
    }
  }

  const data = (ECC_L_FORMAT_BITS << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  const bits = ((data << 10) | rem) ^ 0x5412;
  const bit = (i: number): boolean => ((bits >>> i) & 1) !== 0;
  const set = (x: number, y: number, dark: boolean): void => {
    grid[y]![x] = dark;
    fn[y]![x] = true;
  };

  for (let i = 0; i <= 5; i++) set(8, i, bit(i));
  set(8, 7, bit(6));
  set(8, 8, bit(7));
  set(7, 8, bit(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
  set(8, size - 8, true);

  if (version >= 7) {
    let vrem = version;
    for (let i = 0; i < 12; i++) vrem = (vrem << 1) ^ ((vrem >>> 11) * 0x1f25);
    const vbits = (version << 12) | vrem;
    for (let i = 0; i < 18; i++) {
      const dark = ((vbits >>> i) & 1) !== 0;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      grid[b]![a] = dark;
      fn[b]![a] = true;
      grid[a]![b] = dark;
      fn[a]![b] = true;
    }
  }
}

function placeData(grid: Grid, fn: boolean[][], size: number, codewords: number[]): void {
  let i = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (fn[y]![x] || i >= codewords.length * 8) continue;
        const cw = codewords[i >>> 3] ?? 0;
        grid[y]![x] = ((cw >>> (7 - (i & 7))) & 1) !== 0;
        i++;
      }
    }
  }
}

function maskBit(mask: number, x: number, y: number): boolean {
  switch (mask) {
    case 0: return (x + y) % 2 === 0;
    case 1: return y % 2 === 0;
    case 2: return x % 3 === 0;
    case 3: return (x + y) % 3 === 0;
    case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
    case 5: return ((x * y) % 2) + ((x * y) % 3) === 0;
    case 6: return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
    default: return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
  }
}

function penalty(modules: boolean[][]): number {
  const size = modules.length;
  let score = 0;
  const line = (get: (i: number, j: number) => boolean): void => {
    for (let i = 0; i < size; i++) {
      let run = 1;
      for (let j = 1; j < size; j++) {
        if (get(i, j) === get(i, j - 1)) {
          run++;
        } else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
  };
  line((i, j) => modules[i]![j]!);
  line((i, j) => modules[j]![i]!);

  for (let y = 0; y < size - 1; y++) {
    for (let x = 0; x < size - 1; x++) {
      const c = modules[y]![x];
      if (c === modules[y]![x + 1] && c === modules[y + 1]![x] && c === modules[y + 1]![x + 1]) {
        score += 3;
      }
    }
  }

  const patterns = [0x05d, 0x5d0];
  const scan = (get: (i: number, j: number) => boolean): void => {
    for (let i = 0; i < size; i++) {
      let bits = 0;
      for (let j = 0; j < size; j++) {
        bits = ((bits << 1) & 0x7ff) | (get(i, j) ? 1 : 0);
        if (j >= 10 && patterns.includes(bits)) score += 40;
      }
    }
  };
  scan((i, j) => modules[i]![j]!);
  scan((i, j) => modules[j]![i]!);

  let dark = 0;
  for (const row of modules) for (const cell of row) if (cell) dark++;
  const total = size * size;
  score += Math.floor(Math.abs(dark * 20 - total * 10) / total) * 10;
  return score;
}

/** Encode `text` as a QR symbol. Throws if it does not fit version 10-L. */
export function encodeQr(text: string): QrCode {
  const { spec, codewords } = buildCodewords(text);
  const size = 17 + spec.version * 4;
  const base = makeGrid(size);
  const fn = makeGrid(size) as boolean[][];

  placeTimingAndFormat(base, fn, size, spec.version, 0);
  placeFinders(base, fn, size);
  placeAlignment(base, fn, spec.version, size);
  placeData(base, fn, size, codewords);

  let best: { mask: number; modules: boolean[][]; score: number } | null = null;
  for (let mask = 0; mask < 8; mask++) {
    const grid = base.map((row) => row.slice());
    const fng = fn.map((row) => row.slice());
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (fng[y]![x]) continue;
        grid[y]![x] = (grid[y]![x] ?? false) !== maskBit(mask, x, y);
      }
    }
    placeTimingAndFormat(grid, fng, size, spec.version, mask);
    const modules = grid.map((row) => row.map((cell) => cell === true));
    const score = penalty(modules);
    if (!best || score < best.score) best = { mask, modules, score };
  }
  if (!best) throw new Error('QR mask selection failed');
  return { version: spec.version, size, mask: best.mask, modules: best.modules };
}
