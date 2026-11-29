import { describe, expect, it } from 'vitest';
import {
  buildFoundry,
  composeWave,
  countBonus,
  hpScale,
  reviveHold,
  validateMap,
  wavesForRoom,
  Rng,
  WEAPON_LIST,
  PERK_LIST,
  CLASS_LIST,
} from '@shared';

describe('shared content', () => {
  it('ships 4 classes, 14 weapons and 16 perks', () => {
    expect(CLASS_LIST).toHaveLength(4);
    expect(WEAPON_LIST).toHaveLength(14);
    expect(PERK_LIST).toHaveLength(16);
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

  it('scales enemy HP and wave size with the party (GDD §2.1)', () => {
    expect(hpScale(1)).toBe(1);
    expect(hpScale(4)).toBeCloseTo(2.05);
    expect(reviveHold(2)).toBeCloseTo(3);
    expect(reviveHold(4)).toBeCloseTo(4);
    expect(countBonus(4)).toBe(3);

    const solo = composeWave(1234, 2, 3, 1, 1);
    const party = composeWave(1234, 2, 3, 1, 4);
    expect(solo.length).toBeGreaterThan(0);
    expect(party.length).toBeGreaterThan(solo.length);

    expect(wavesForRoom('gauntlet', new Rng(1))).toBe(4);
    for (let seed = 1; seed <= 20; seed++) {
      expect([2, 3]).toContain(wavesForRoom('combat', new Rng(seed)));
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
