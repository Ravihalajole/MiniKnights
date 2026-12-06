import { describe, expect, it } from 'vitest';
import { buildFoundry, validateMap, WEAPON_LIST } from '@shared';

describe('shared content', () => {
  it('ships 14 weapons', () => {
    expect(WEAPON_LIST).toHaveLength(14);
  });

  it('has unique weapon ids and positive stats', () => {
    const ids = new Set(WEAPON_LIST.map((w) => w.id));
    expect(ids.size).toBe(WEAPON_LIST.length);
    for (const w of WEAPON_LIST) {
      expect(w.damage).toBeGreaterThan(0);
      expect(w.fireRate).toBeGreaterThan(0);
      expect(w.mag).toBeGreaterThan(0);
      expect(w.projectileSpeed).toBeGreaterThan(0);
    }
  });

});

describe('foundry map', () => {
  it('passes structural validation', () => {
    const map = buildFoundry();
    const result = validateMap(map);
    expect(result.errors).toEqual([]);
    expect(result.ok).toBe(true);
  });

  it('is 48×36 tiles and has 6 spawns', () => {
    const map = buildFoundry();
    expect(map.width).toBe(48);
    expect(map.height).toBe(36);
    expect(map.spawns).toHaveLength(6);
  });
});
