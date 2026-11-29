import { ARENA_CENTER, ARENA_IDS, buildArena, buildFoundry, buildRuins, validateMap } from '@shared';

describe('PvP arenas', () => {
  it('validates both 48x36 arenas and keeps every spawn walkable', () => {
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
    const a = buildFoundry();
    const b = buildRuins();
    expect(a.id).not.toBe(b.id);
    expect(a.theme).not.toBe(b.theme);
    let diff = 0;
    for (let i = 0; i < a.tiles.length; i++) if (a.tiles[i] !== b.tiles[i]) diff++;
    expect(diff).toBeGreaterThan(150);
  });

  it('places the crate pedestal on walkable floor in both arenas', () => {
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
  });
});
