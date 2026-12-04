import {
  ARENA_CENTER,
  ARENA_IDS,
  buildArena,
  buildFoundry,
  buildPark,
  buildRuins,
  isChasmEdge,
  makeMapCollision,
  Tile,
  validateMap,
} from '@shared';

describe('PvP arenas', () => {
  it('validates every 48x36 arena and keeps every spawn walkable', () => {
    for (const id of ARENA_IDS) {
      const map = buildArena(id);
      const check = validateMap(map);
      expect(check.ok, `${id}: ${check.errors.join(' | ')}`).toBe(true);
      expect(map.width).toBe(48);
      expect(map.height).toBe(36);
      expect(map.spawns.length).toBeGreaterThanOrEqual(4);
    }
  });

  it('gives each arena a distinct layout and theme', () => {
    const arenas = [buildFoundry(), buildRuins(), buildPark()];
    for (let i = 0; i < arenas.length; i++) {
      for (let j = i + 1; j < arenas.length; j++) {
        const a = arenas[i]!;
        const b = arenas[j]!;
        expect(a.id).not.toBe(b.id);
        expect(a.theme).not.toBe(b.theme);
        let diff = 0;
        for (let k = 0; k < a.tiles.length; k++) if (a.tiles[k] !== b.tiles[k]) diff++;
        expect(diff).toBeGreaterThan(150);
      }
    }
  });

  it('builds every arena deterministically on server and client', () => {
    for (const id of ARENA_IDS) {
      const a = buildArena(id);
      const b = buildArena(id);
      expect([...a.tiles], id).toEqual([...b.tiles]);
      expect(a.props, id).toEqual(b.props);
      expect(a.spawns, id).toEqual(b.spawns);
    }
  });

  it('keeps the park 180-degree rotationally symmetric', () => {
    const map = buildPark();
    let tileMismatches = 0;
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        if (map.tiles[y * map.width + x] !== map.tiles[(map.height - 1 - y) * map.width + (map.width - 1 - x)]) {
          tileMismatches++;
        }
      }
    }
    expect(tileMismatches).toBe(0);
    const mirrored = new Set(
      map.props.map((p) => `${p.kind}:${map.width - 1 - p.x / 32},${map.height - 1 - p.y / 32}`),
    );
    for (const p of map.props) {
      expect(mirrored.has(`${p.kind}:${p.x / 32},${p.y / 32}`), `${p.kind} ${p.x},${p.y}`).toBe(true);
    }
  });

  it('places the crate pedestal on walkable floor in every arena', () => {
    for (const id of ARENA_IDS) {
      const map = buildArena(id);
      const c = ARENA_CENTER[id];
      const t = map.tiles[Math.floor(c.y / 32) * map.width + Math.floor(c.x / 32)];
      expect(t).toBe(0);
    }
  });

  it('has a lava pit, chasm ring, spike traps, bushes, pads and teleporters', () => {
    const foundry = buildFoundry();
    const ruins = buildRuins();
    const park = buildPark();
    const has = (map: { tiles: Uint8Array }, tile: number): boolean => map.tiles.includes(tile);
    expect(has(foundry, 2)).toBe(true); // lava
    expect(has(foundry, 5)).toBe(true); // spike
    expect(has(foundry, 4)).toBe(true); // bush
    expect(has(foundry, 6)).toBe(true); // pad
    expect(has(foundry, 7)).toBe(true); // teleporter
    expect(has(ruins, 3)).toBe(true); // chasm
    expect(has(ruins, 5)).toBe(true);
    expect(has(ruins, 4)).toBe(true);
    expect(has(ruins, 6)).toBe(true);
    expect(has(ruins, 7)).toBe(true);
    // The park uses ponds (chasm), fire pits (lava), rose beds (spike),
    // hedges (bush) and trampolines (pad); it has no teleporters.
    expect(has(park, 2)).toBe(true);
    expect(has(park, 3)).toBe(true);
    expect(has(park, 4)).toBe(true);
    expect(has(park, 5)).toBe(true);
    expect(has(park, 6)).toBe(true);
  });
});

describe('destructible-prop collision', () => {
  it('drops a broken prop from the live rect list and puts it back on reset', () => {
    const map = buildPark();
    const solid = map.props.find((p) => p.solid);
    expect(solid).toBeDefined();
    const collision = makeMapCollision(map);
    const before = collision.solidRects.length;
    expect(before).toBeGreaterThan(0);

    const cx = solid!.x + 2;
    const cy = solid!.y + 2;
    expect(collision.canOccupy(cx, cy)).toBe(false);

    collision.breakProp(solid!.id);
    expect(collision.solidRects.length).toBe(before - 1);
    // The crate no longer ghosts: prediction and the server now agree.
    expect(collision.canOccupy(cx, cy)).toBe(true);

    // Breaking the same id twice is harmless.
    collision.breakProp(solid!.id);
    expect(collision.solidRects.length).toBe(before - 1);

    collision.restoreProps();
    expect(collision.solidRects.length).toBe(before);
    expect(collision.canOccupy(cx, cy)).toBe(false);
  });
});

describe('park pond rim', () => {
  it('separates the shallow rim from open water', () => {
    const map = buildPark();
    let edge = 0;
    let deep = 0;
    for (let y = 1; y < map.height - 1; y++) {
      for (let x = 1; x < map.width - 1; x++) {
        if ((map.tiles[y * map.width + x] ?? Tile.Wall) !== Tile.Chasm) continue;
        if (isChasmEdge(map, x, y)) edge++;
        else deep++;
      }
    }
    // Both must exist or the two-tier pond rule degenerates into one.
    expect(edge).toBeGreaterThan(0);
    expect(deep).toBeGreaterThan(0);
  });
});
