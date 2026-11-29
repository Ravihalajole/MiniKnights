import { MAP_H, MAP_W, TILE_SIZE } from '../constants';
import { Tile, type MapDef, type PropDef, type PropKind } from '../types';

/**
 * "Overgrown Ruins" — PvP Arena 2 (GDD §6.3).
 * Jungle temple: sunken chasm plaza, bush maze north, long east sightline,
 * spike terrace west and a bounce pad in the south shallows.
 */
export function buildRuins(): MapDef {
  const w = MAP_W;
  const h = MAP_H;
  const tiles = new Uint8Array(w * h); // Floor
  const props: PropDef[] = [];
  let nextId = 1;

  const set = (x: number, y: number, t: number): void => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    tiles[y * w + x] = t;
  };
  const rect = (x: number, y: number, rw: number, rh: number, t: number): void => {
    for (let yy = y; yy < y + rh; yy++) for (let xx = x; xx < x + rw; xx++) set(xx, yy, t);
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

  // ── Shell ────────────────────────────────────────────────────────────────
  rect(0, 0, w, 1, Tile.Wall);
  rect(0, h - 1, w, 1, Tile.Wall);
  rect(0, 0, 1, h, Tile.Wall);
  rect(w - 1, 0, 1, h, Tile.Wall);

  // ── Sunken plaza: chasm ring with four bridge gaps ───────────────────────
  rect(19, 14, 10, 1, Tile.Chasm);
  rect(19, 21, 10, 1, Tile.Chasm);
  rect(19, 14, 1, 8, Tile.Chasm);
  rect(28, 14, 1, 8, Tile.Chasm);
  // Bridges (floor) at the middle of each side.
  rect(23, 14, 2, 1, Tile.Floor);
  rect(23, 21, 2, 1, Tile.Floor);
  rect(19, 17, 1, 2, Tile.Floor);
  rect(28, 17, 1, 2, Tile.Floor);
  // Center dais is always safe: the power crate lands here.
  rect(23, 17, 2, 2, Tile.Floor);
  set(21, 16, Tile.Teleport);
  set(26, 19, Tile.Teleport);

  // ── North bush maze (stealth) with a broken pillar shortcut ─────────────
  rect(4, 3, 6, 2, Tile.Bush);
  rect(12, 3, 4, 2, Tile.Bush);
  rect(18, 3, 3, 2, Tile.Bush);
  rect(24, 3, 3, 2, Tile.Bush);
  rect(30, 3, 4, 2, Tile.Bush);
  rect(37, 3, 7, 2, Tile.Bush);
  rect(6, 6, 8, 1, Tile.Bush);
  rect(17, 6, 6, 1, Tile.Bush);
  rect(27, 6, 7, 1, Tile.Bush);
  rect(38, 6, 6, 1, Tile.Bush);
  rect(4, 9, 5, 2, Tile.Bush);
  rect(12, 9, 5, 2, Tile.Bush);
  rect(31, 9, 5, 2, Tile.Bush);
  rect(39, 9, 5, 2, Tile.Bush);

  // ── East long sightline, broken by two crates ────────────────────────────
  rect(34, 13, 11, 1, Tile.Wall);
  rect(34, 24, 11, 1, Tile.Wall);
  rect(34, 13, 1, 12, Tile.Wall);
  rect(44, 13, 1, 12, Tile.Wall);
  // Openings so the sightline room is part of the arena, not a sealed box.
  rect(38, 13, 3, 1, Tile.Floor);
  rect(38, 24, 3, 1, Tile.Floor);
  rect(34, 17, 1, 2, Tile.Floor);
  rect(44, 20, 1, 2, Tile.Floor);
  rect(39, 17, 1, 2, Tile.Floor);
  rect(42, 21, 1, 2, Tile.Floor);

  // ── West terrace: spikes and a barrel cluster ────────────────────────────
  rect(3, 15, 7, 1, Tile.Wall);
  rect(3, 22, 7, 1, Tile.Wall);
  rect(3, 15, 1, 8, Tile.Wall);
  rect(9, 15, 1, 8, Tile.Wall);
  // Two terrace entrances, north and south.
  rect(5, 15, 2, 1, Tile.Floor);
  rect(5, 22, 2, 1, Tile.Floor);
  rect(5, 17, 3, 2, Tile.Spike);
  rect(5, 20, 3, 2, Tile.Spike);
  rect(6, 18, 1, 1, Tile.Floor);

  // ── South shallows: no slow, bounce pad into the plaza ──────────────────
  rect(20, 28, 8, 4, Tile.Floor);
  set(24, 30, Tile.Pad);
  rect(17, 31, 2, 2, Tile.Bush);
  rect(29, 31, 2, 2, Tile.Bush);

  // ── Cover and destructibles ──────────────────────────────────────────────
  const pillars: [number, number][] = [
    [14, 12], [33, 12], [14, 24], [33, 24], [23, 11], [23, 26],
  ];
  for (const [px, py] of pillars) addProp('pillar', px, py, 2, 2, { hp: 80, solid: true });

  const crates: [number, number][] = [
    [5, 12], [9, 12], [38, 15], [41, 19], [38, 23], [15, 28], [32, 28],
  ];
  for (const [cx, cy] of crates) addProp('crate', cx, cy, 1, 1, { hp: 25, solid: true });

  const barrels: [number, number][] = [
    [6, 16], [7, 16], [6, 21], [7, 21], [16, 18], [31, 18], [22, 27], [25, 27],
  ];
  for (const [bx, by] of barrels) addProp('barrel', bx, by, 1, 1, { hp: 30, solid: true });

  // ── Torches ──────────────────────────────────────────────────────────────
  const torches: [number, number][] = [
    [2, 1], [12, 1], [24, 1], [36, 1], [45, 1],
    [2, 34], [12, 34], [24, 34], [36, 34], [45, 34],
    [1, 13], [1, 25], [46, 13], [46, 25],
  ];
  for (const [tx, ty] of torches) addProp('torch', tx, ty, 1, 1, { solid: false, meta: { radius: 130 } });

  const spawns = [
    { x: 5.5 * TILE_SIZE, y: 4.5 * TILE_SIZE },
    { x: 42.5 * TILE_SIZE, y: 4.5 * TILE_SIZE },
    { x: 5.5 * TILE_SIZE, y: 31.5 * TILE_SIZE },
    { x: 42.5 * TILE_SIZE, y: 31.5 * TILE_SIZE },
    { x: 24.5 * TILE_SIZE, y: 4.5 * TILE_SIZE },
    { x: 24.5 * TILE_SIZE, y: 31.5 * TILE_SIZE },
  ];

  return {
    id: 'ruins',
    name: 'Overgrown Ruins',
    width: w,
    height: h,
    tileSize: TILE_SIZE,
    tiles,
    props,
    spawns,
    theme: 'ruins',
  };
}
