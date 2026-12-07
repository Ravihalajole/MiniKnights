import { MAP_H, MAP_W, TILE_SIZE } from '../constants';
import { Tile, type MapDef, type PropDef, type PropKind } from '../types';

/**
 * "Foundry" — the Phase 2 sandbox arena and PvP Arena 1.
 * 48×36 tiles. Built from rectangles so the layout is readable and validated.
 */
export function buildFoundry(): MapDef {
  const w = MAP_W;
  const h = MAP_H;
  const tiles = new Uint8Array(w * h); // default: Floor (0)
  const props: PropDef[] = [];
  let nextId = 1;

  const set = (x: number, y: number, t: number): void => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    tiles[y * w + x] = t;
  };
  const rect = (x: number, y: number, rw: number, rh: number, t: number): void => {
    for (let yy = y; yy < y + rh; yy++) for (let xx = x; xx < x + rw; xx++) set(xx, yy, t);
  };
  const hWall = (x0: number, x1: number, y: number, gaps: [number, number][] = []): void => {
    for (let x = x0; x <= x1; x++) {
      const inGap = gaps.some(([gx, gl]) => x >= gx && x < gx + gl);
      if (!inGap) set(x, y, Tile.Wall);
    }
  };
  const vWall = (x: number, y0: number, y1: number, gaps: [number, number][] = []): void => {
    for (let y = y0; y <= y1; y++) {
      const inGap = gaps.some(([gy, gl]) => y >= gy && y < gy + gl);
      if (!inGap) set(x, y, Tile.Wall);
    }
  };

  const addProp = (
    kind: PropKind,
    tx: number,
    ty: number,
    tw = 1,
    th = 1,
    extra: Partial<PropDef> = {},
  ): void => {
    props.push({
      id: nextId++,
      kind,
      x: tx * TILE_SIZE,
      y: ty * TILE_SIZE,
      w: tw * TILE_SIZE,
      h: th * TILE_SIZE,
      ...extra,
    });
  };

  // ── Outer shell ──────────────────────────────────────────────────────────
  rect(0, 0, w, 1, Tile.Wall);
  rect(0, h - 1, w, 1, Tile.Wall);
  rect(0, 0, 1, h, Tile.Wall);
  rect(w - 1, 0, 1, h, Tile.Wall);

  // ── Four corner zones, each with two wide doors ──────────────────────────
  hWall(1, 15, 9, [[6, 2]]);
  hWall(32, 46, 9, [[40, 2]]);
  vWall(14, 1, 8, [[4, 2]]);
  vWall(33, 1, 8, [[4, 2]]);

  hWall(1, 15, 26, [[6, 2]]);
  hWall(32, 46, 26, [[40, 2]]);
  vWall(14, 27, 34, [[4, 2]]);
  vWall(33, 27, 34, [[4, 2]]);

  // ── Central furnace room (10×8) with four doors ─────────────────────────
  hWall(18, 29, 13, [[23, 2]]);
  hWall(18, 29, 22, [[23, 2]]);
  vWall(18, 14, 21, [[17, 2]]);
  vWall(29, 14, 21, [[17, 2]]);

  // ── South lava pit with two bridges ──────────────────────────────────────
  rect(19, 30, 10, 4, Tile.Lava);
  rect(22, 30, 1, 4, Tile.Floor);
  rect(25, 30, 1, 4, Tile.Floor);

  // ── Cover: pillars (2×2) ─────────────────────────────────────────────────
  const pillars: [number, number][] = [
    [4, 3], [11, 3], [36, 3], [43, 3],
    [4, 30], [11, 30], [36, 30], [43, 30],
    [20, 15], [27, 15], [20, 20], [27, 20],
    [16, 15], [31, 15],
  ];
  for (const [px, py] of pillars) addProp('pillar', px, py, 2, 2, { hp: 80, solid: true });

  // ── Destructible crates ──────────────────────────────────────────────────
  const crates: [number, number][] = [
    [7, 11], [8, 11], [39, 11], [40, 11],
    [22, 5], [25, 5], [8, 23], [39, 23],
    [23, 27], [24, 27], [16, 7], [31, 7],
  ];
  for (const [cx, cy] of crates) addProp('crate', cx, cy, 1, 1, { hp: 25, solid: true });

  // ── Explosive barrels ────────────────────────────────────────────────────
  const barrels: [number, number][] = [
    [22, 11], [25, 11], [22, 24], [25, 24],
    [17, 18], [30, 18], [10, 16], [37, 16],
    [23, 29], [21, 34], [26, 34],
  ];
  for (const [bx, by] of barrels) addProp('barrel', bx, by, 1, 1, { hp: 30, solid: true });

  // ── Training dummies (breakable cover, no AI) ─────────────────────────────
  for (const [dx, dy] of [[12, 18], [35, 18], [24, 7], [24, 28]] as [number, number][]) {
    addProp('dummy', dx, dy, 1, 1, { hp: 120, solid: true });
  }

  // ── Tactical floor ───────────────────────────────────────────────────────
  rect(2, 23, 3, 3, Tile.Spike); // west spike run
  rect(43, 23, 3, 3, Tile.Spike); // east spike run
  rect(19, 10, 2, 2, Tile.Spike); // furnace approach
  rect(27, 10, 2, 2, Tile.Spike);

  rect(5, 18, 4, 3, Tile.Bush);
  rect(39, 18, 4, 3, Tile.Bush);
  rect(16, 5, 4, 3, Tile.Bush);
  rect(29, 5, 4, 3, Tile.Bush);
  rect(15, 32, 3, 2, Tile.Bush);
  rect(30, 32, 3, 2, Tile.Bush);

  set(5, 33, Tile.Pad);
  set(42, 33, Tile.Pad);
  set(24, 2, Tile.Pad);
  set(2, 17, Tile.Teleport);
  set(45, 17, Tile.Teleport);

  // ── Wall torches (light sources) ─────────────────────────────────────────
  const torches: [number, number][] = [
    [3, 1], [10, 1], [18, 1], [24, 1], [29, 1], [37, 1], [44, 1],
    [3, 34], [10, 34], [18, 34], [29, 34], [37, 34], [44, 34],
    [1, 12], [1, 22], [46, 12], [46, 22],
    [19, 12], [28, 12], [19, 23], [28, 23],
  ];
  for (const [tx, ty] of torches) {
    addProp('torch', tx, ty, 1, 1, { solid: false, meta: { radius: 130 } });
  }

  const spawns = [
    { x: 7.5 * TILE_SIZE, y: 5.5 * TILE_SIZE },
    { x: 45.5 * TILE_SIZE, y: 2.5 * TILE_SIZE },
    { x: 3.5 * TILE_SIZE, y: 32.5 * TILE_SIZE },
    { x: 44.5 * TILE_SIZE, y: 32.5 * TILE_SIZE },
    { x: 15.5 * TILE_SIZE, y: 2.5 * TILE_SIZE },
    { x: 32.5 * TILE_SIZE, y: 2.5 * TILE_SIZE },
  ];

  return {
    id: 'foundry',
    name: 'The Foundry',
    width: w,
    height: h,
    tileSize: TILE_SIZE,
    tiles,
    props,
    spawns,
    theme: 'foundry',
  };
}
