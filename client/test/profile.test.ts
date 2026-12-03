import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_LOOK_ID, decodeLook, encodeLook, getBack, levelInfo } from '@shared';
import {
  emptyProfile,
  loadProfile,
  profileLevel,
  recordMatch,
  resetProfileCache,
  sanitizeProfile,
  sanitizeHistory,
  sanitizeProfileName,
  sanitizeStats,
  saveProfile,
} from '../src/profile';

const store = new Map<string, string>();

beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  });
  resetProfileCache();
});

describe('profile storage', () => {
  it('migrates the legacy callsign', () => {
    store.set('mk.name.v1', 'OldTimer');
    expect(loadProfile().name).toBe('OldTimer');
    expect(loadProfile().look).toBe(DEFAULT_LOOK_ID);
    expect(loadProfile().stats.matches).toBe(0);
    // A new knight wears nothing on their back.
    expect(getBack(decodeLook(DEFAULT_LOOK_ID).back).kind).toBe('none');
  });

  it('moves the old all-zero default onto the bare back once', () => {
    store.set('mk.profile.v1', JSON.stringify({ name: 'Vet', look: 0, stats: { xp: 9000 } }));
    const loaded = loadProfile();
    expect(loaded.look).toBe(DEFAULT_LOOK_ID);
    // The migration is written back so it only happens once.
    expect(JSON.parse(store.get('mk.profile.v1')!).look).toBe(DEFAULT_LOOK_ID);
    resetProfileCache();
    // Picking the Utility Pack afterwards sticks.
    saveProfile({ look: 0 });
    resetProfileCache();
    expect(loadProfile().look).toBe(0);
  });

  it('migrates the old bit-field look and drops the retired held slot', () => {
    const legacy = 3 | (2 << 6) | (4 << 10) | (1 << 14) | (2 << 20) | (3 << 24) | (2 << 28);
    store.set('mk.profile.v1', JSON.stringify({ name: 'Vet', look: legacy, stats: { xp: 10_000_000 } }));
    const loaded = loadProfile();
    expect(decodeLook(loaded.look)).toMatchObject({
      skin: 3,
      outfit: 2,
      headwear: 4,
      face: 1,
      back: 2,
      accessory: 0,
      trail: 2,
    });
    expect(store.get('mk.lookSchema.v3')).toBe('1');
  });

  it('migrates a 0.9.3 mixed-radix look to the fixed-radix layout', () => {
    // [skin, outfit, headwear, face, back, accessory, trail] with the old sizes.
    let v2 = 0;
    for (const [value, radix] of [[0, 39], [1, 6], [0, 39], [0, 39], [5, 39], [0, 31], [0, 5]]) {
      v2 = v2 * (radix as number) + (value as number);
    }
    store.set('mk.lookSchema.v2', '1');
    store.set('mk.profile.v1', JSON.stringify({ name: 'Vet', look: v2, stats: { xp: 0 } }));
    const loaded = loadProfile();
    expect(decodeLook(loaded.look)).toMatchObject({
      skin: 0,
      outfit: 1,
      headwear: 0,
      face: 0,
      back: 5,
      accessory: 0,
      trail: 0,
    });
    expect(store.get('mk.lookSchema.v3')).toBe('1');
  });

  it('sanitises names, looks and stats', () => {
    expect(sanitizeProfileName('  Sir\u0000  Knight  ')).toBe('Sir Knight');
    expect(sanitizeProfileName('x'.repeat(40)).length).toBe(12);
    expect(sanitizeProfileName(12 as never)).toBe('');

    const profile = sanitizeProfile({
      name: 'Ace',
      look: encodeLook({ color: 3, pattern: 2, hat: 4 }),
      stats: { matches: 2, wins: 9, kills: -4, deaths: 3.9, bestFloor: 500, xp: 4000, playMs: 1200 },
    });
    expect(profile.look).toBe(encodeLook({ color: 3, pattern: 2, hat: 4 }));
    expect(profile.stats.wins).toBe(2);
    expect(profile.stats.kills).toBe(0);
    expect(profile.stats.deaths).toBe(3);
    expect(profile.stats.bestFloor).toBe(99);

    // Locked cosmetics are removed rather than shown above level.
    const locked = sanitizeProfile({ look: encodeLook({ color: 3, pattern: 2, hat: 4 }), stats: { xp: 0 } });
    expect(locked.look).toBe(0);

    expect(sanitizeStats(null)).toEqual(emptyProfile().stats);
  });

  it('persists look and stats together', () => {
    // A real (level 2) look: level 1 would clamp it back to the default.
    const look = encodeLook({ skin: 1 });
    saveProfile({ name: 'Pilot', look, stats: { xp: 300 } });
    expect(store.has('mk.profile.v1')).toBe(true);
    expect(store.get('mk.name.v1')).toBe('Pilot');
    resetProfileCache();
    const loaded = loadProfile();
    expect(loaded.name).toBe('Pilot');
    expect(loaded.look).toBe(look);
    expect(loaded.stats.xp).toBe(300);
  });
});

describe('match rewards', () => {
  it('records a PvP win and levels up once', () => {
    const reward = recordMatch({ mode: 'pvp', won: true, kills: 10, deaths: 2, floors: 0, durationMs: 120_000 });
    expect(reward.xp).toBe(260);
    expect(reward.levelBefore).toBe(1);
    expect(reward.levelAfter).toBe(2);
    expect(reward.leveledUp).toBe(true);

    const p = loadProfile();
    expect(p.stats).toMatchObject({ matches: 1, wins: 1, kills: 10, deaths: 2, xp: 260 });
    expect(profileLevel(p)).toBe(2);
  });

  it('records a co-op loss without a win and remembers the deepest floor', () => {
    recordMatch({ mode: 'coop', won: false, kills: 4, deaths: 0, floors: 3, durationMs: 90_000 });
    recordMatch({ mode: 'coop', won: false, kills: 2, deaths: 0, floors: 2, durationMs: 30_000 });
    const p = loadProfile();
    expect(p.stats.matches).toBe(2);
    expect(p.stats.wins).toBe(0);
    expect(p.stats.bestFloor).toBe(3);
    expect(p.stats.kills).toBe(6);
    expect(p.stats.playMs).toBe(120_000);
  });

  it('keeps a newest-first match history with a cap', () => {
    recordMatch({ mode: 'pvp', won: true, kills: 3, deaths: 1, floors: 0, durationMs: 1000 });
    recordMatch({ mode: 'coop', won: false, kills: 2, deaths: 0, floors: 4, durationMs: 1000 });
    const p = loadProfile();
    expect(p.history).toHaveLength(2);
    expect(p.history[0]).toMatchObject({ mode: 'coop', won: false, kills: 2, floors: 4 });
    expect(p.history[1]).toMatchObject({ mode: 'pvp', won: true, kills: 3 });
    expect(p.history[0]!.at).toBeGreaterThan(0);
  });

  it('sanitises match history entries and caps the list', () => {
    const raw = Array.from({ length: 30 }, (_, i) => ({
      mode: i % 2 === 0 ? 'pvp' : 'coop',
      won: i % 3 === 0,
      kills: i,
      deaths: -1,
      floors: 500,
      xp: 10,
      at: 1000 + i,
    }));
    const history = sanitizeHistory([...raw, { mode: 'nope' }, null, 'x']);
    expect(history).toHaveLength(20);
    expect(history[0]).toMatchObject({ mode: 'pvp', kills: 0, deaths: 0, floors: 99 });
    expect(sanitizeHistory(undefined)).toEqual([]);
  });

  it('adds XP across matches and reports the new level', () => {
    recordMatch({ mode: 'pvp', won: true, kills: 0, deaths: 0, floors: 0, durationMs: 1 });
    const second = recordMatch({ mode: 'pvp', won: true, kills: 0, deaths: 0, floors: 0, durationMs: 1 });
    expect(levelInfo(loadProfile().stats.xp).level).toBe(second.levelAfter);
    expect(second.levelAfter).toBeGreaterThanOrEqual(second.levelBefore);
  });
});
