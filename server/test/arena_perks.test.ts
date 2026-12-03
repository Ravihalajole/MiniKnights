import {
  ARENA_CENTER,
  BTN,
  DT,
  PERK_LIST,
  PERKS,
  Rng,
  WEAPONS,
  buildArena,
  makeBody,
  skillStats,
} from '@shared';
import { ArenaMatch } from '../src/room/arena/arenaMatch';
import { tryFire } from '../src/room/arena/combat';
import { applyPerk, damageMul, dashCdMul, draftOptions, fireRateMul, knockbackDealt, knockbackTaken, speedOf } from '../src/room/arena/perks';
import type { PlayerEnt } from '../src/room/state';

function player(id: number, skill: number, name: string): PlayerEnt {
  return {
    id, token: `t${id}`, name, look: 0, skill, ready: true, connected: true, ping: 0, lagMs: 0, slot: id - 1, conn: null,
    body: makeBody(0, 0), aim: 0, hp: skillStats(skill).maxHp, maxHp: skillStats(skill).maxHp, alive: true,
    respawnAt: 0, respawns: 0, kills: 0, deaths: 0, ammo: 12, reloadTimer: 0, fireCd: 0, firing: false,
    lastSeq: 0, ackSeq: 0, lastInputAt: 0, input: null, downed: false, out: false, bleedAt: 0,
    reviveProgress: 0, interactHeld: false, weaponSlots: ['pistol', 'pistol'], activeSlot: 0,
    ammoSlots: [12, 12], reloadSlots: [0, 0], blessings: [], damageDealt: 0, shotsFired: 0,
    shotsHit: 0, revives: 0, goldGained: 0,
  };
}

function arena(perk?: string): { match: ArenaMatch; a: PlayerEnt; b: PlayerEnt } {
  const a = player(1, 0, 'A');
  const b = player(2, 1, 'B');
  const match = new ArenaMatch(buildArena('foundry'), [a, b], 9, 0, 'foundry');
  match.skipIntro();
  if (perk) match.grantPerk(a.id, perk);
  return { match, a, b };
}

function shoot(match: ArenaMatch, a: PlayerEnt, ticks = 12): void {
  match.queueInput(a, { seq: 1, mx: 0, my: 0, ax: 1, ay: 0, btn: BTN.FIRE, dt: 1 });
  a.lastInputAt = match.time;
  for (let i = 0; i < ticks; i++) {
    match.step(DT);
    match.queueInput(a, { seq: 1, mx: 0, my: 0, ax: 1, ay: 0, btn: BTN.FIRE, dt: 1 });
    a.lastInputAt = match.time;
  }
}

describe('all 16 PvP perks have an observable effect', () => {
  it('bouncing_bullets: a fired bullet keeps a bounce charge', () => {
    const { match, a } = arena('bouncing_bullets');
    tryFire(match, match.fighters[0]!);
    expect(match.bullets[0]!.bounces).toBeGreaterThanOrEqual(1);
  });

  it('fire_dash: dashing leaves burning patches', () => {
    const { match, a } = arena('fire_dash');
    match.queueInput(a, { seq: 1, mx: 1, my: 0, ax: 1, ay: 0, btn: BTN.DASH, dt: 1 });
    a.lastInputAt = match.time;
    match.step(DT);
    expect(match.firePatches.length).toBeGreaterThan(0);
  });

  it('death_grenade: a dying player damages a neighbour', () => {
    const a = player(1, 0, 'A');
    const b = player(2, 1, 'B');
    const c = player(3, 2, 'C');
    const match = new ArenaMatch(buildArena('foundry'), [a, b, c], 9, 0, 'foundry');
    match.skipIntro();
    match.grantPerk(a.id, 'death_grenade');
    a.body.x = 300;
    a.body.y = 300;
    b.body.x = 330;
    b.body.y = 300;
    const hp = b.hp;
    match.damage(match.fighterById(a.id)!, 999, c.id, a.body.x, a.body.y, false);
    match.step(0.7);
    expect(b.hp).toBeLessThan(hp);
  });

  it('vampiric: bullet hits heal the shooter', () => {
    const { match, a, b } = arena('vampiric');
    a.body.x = 200;
    a.body.y = 200;
    b.body.x = 300;
    b.body.y = 200;
    a.hp = 50;
    shoot(match, a);
    expect(a.hp).toBeGreaterThan(50);
  });

  it('giant_knockback: more knockback dealt and less taken', () => {
    const { match } = arena('giant_knockback');
    expect(knockbackDealt(match.fighters[0]!)).toBeGreaterThan(1);
    expect(knockbackTaken(match.fighters[0]!)).toBeLessThan(1);
  });

  it('glass_cannon: +30% damage and -25% max HP', () => {
    const { match } = arena('glass_cannon');
    const f = match.fighters[0]!;
    expect(damageMul(f)).toBeCloseTo(1.3);
    expect(f.maxHp).toBe(Math.floor(skillStats(0).maxHp * 0.75));
  });

  it('quick_feet: faster movement and shorter dash cooldown', () => {
    const { match } = arena('quick_feet');
    const f = match.fighters[0]!;
    expect(speedOf(f)).toBeGreaterThan(skillStats(0).speed);
    expect(dashCdMul(f)).toBeLessThan(1);
    // The client predicts with this factor, so it must follow the perk.
    expect(match.youFor(f.p).speedMul).toBeGreaterThan(1);
  });

  it('ricochet: a missed bullet curves into an enemy', () => {
    const { match, a, b } = arena('ricochet');
    a.body.x = 200;
    a.body.y = 200;
    b.body.x = 200;
    b.body.y = 120;
    a.aim = -Math.PI / 2;
    match.queueInput(a, { seq: 1, mx: 0, my: 0, ax: 0, ay: -1, btn: BTN.FIRE | BTN.AIM_ACTIVE, dt: 1 });
    a.lastInputAt = match.time;
    for (let i = 0; i < 14; i++) match.step(DT);
    expect(b.hp).toBeLessThan(b.maxHp);
  });

  it('second_wind: survives one lethal hit per round', () => {
    const { match, a } = arena('second_wind');
    const f = match.fighterById(a.id)!;
    match.damage(f, 999, 2, a.body.x, a.body.y, false);
    expect(f.alive).toBe(true);
    expect(a.hp).toBe(1);
    match.damage(f, 999, 2, a.body.x, a.body.y, false);
    expect(f.alive).toBe(false);
  });

  it('ammo_magnet: collects a weapon 100 px away', () => {
    const { match, a } = arena('ammo_magnet');
    match.weaponDrops.push({ id: 1, x: a.body.x + 100, y: a.body.y, weaponId: 'minigun', until: match.time + 20 });
    match.step(DT);
    expect(match.fighterById(a.id)!.weaponId).toBe('minigun');
  });

  it('bullet_time: dashing slows nearby enemies', () => {
    const { match, a, b } = arena('bullet_time');
    a.body.x = 300;
    a.body.y = 300;
    b.body.x = 330;
    b.body.y = 300;
    match.queueInput(a, { seq: 1, mx: 1, my: 0, ax: 1, ay: 0, btn: BTN.DASH, dt: 1 });
    a.lastInputAt = match.time;
    match.step(DT);
    expect(match.fighterById(b.id)!.slowUntil).toBeGreaterThan(match.time);
  });

  it('thorns: contact damage is reflected', () => {
    const { match, a, b } = arena('thorns');
    const hp = b.hp;
    match.damage(match.fighterById(a.id)!, 20, b.id, a.body.x, a.body.y, true);
    expect(b.hp).toBeLessThan(hp);
  });

  it('juggernaut: +35 max HP and slower movement', () => {
    const { match } = arena('juggernaut');
    const f = match.fighters[0]!;
    expect(f.maxHp).toBe(skillStats(0).maxHp + 35);
    expect(speedOf(f)).toBeLessThan(skillStats(0).speed);
    expect(match.youFor(f.p).speedMul).toBeLessThan(1);
  });

  it('phase_shift: dash crosses a wall tile', () => {
    const { match, a } = arena('phase_shift');
    a.body.x = 15.5 * 32;
    a.body.y = 4.5 * 32;
    match.queueInput(a, { seq: 1, mx: -1, my: 0, ax: -1, ay: 0, btn: BTN.DASH, dt: 1 });
    a.lastInputAt = match.time;
    for (let i = 0; i < 8; i++) match.step(DT);
    expect(a.body.x).toBeLessThan(15 * 32);
  });

  it('lucky_shells: some shots deal double damage', () => {
    const { match } = arena('lucky_shells');
    const f = match.fighters[0]!;
    f.weaponId = 'pistol';
    f.ammo = 999;
    for (let i = 0; i < 300; i++) {
      f.fireCd = 0;
      f.reload = 0;
      tryFire(match, f);
    }
    expect(Math.max(...match.bullets.map((b) => b.damage))).toBeGreaterThan(12);
  });

  it('berserker: low HP raises fire rate and speed', () => {
    const { match, a } = arena('berserker');
    const f = match.fighterById(a.id)!;
    const base = speedOf(f);
    a.hp = Math.floor(f.maxHp * 0.3);
    expect(fireRateMul(f)).toBeGreaterThan(1);
    expect(speedOf(f)).toBeGreaterThan(base);
  });

  it('deals three unique cards per hand', () => {
    const { match } = arena();
    const f = match.fighters[0]!;
    for (let seed = 0; seed < 50; seed++) {
      const ids = draftOptions(f, new Rng(seed)).map((p) => p.id);
      expect(new Set(ids).size).toBe(3);
    }
  });

  it('caps stacks, removes capped perks from the draft and falls back to Vitality', () => {
    const { match } = arena();
    const f = match.fighters[0]!;
    for (let i = 0; i < PERKS['quick_feet']!.maxStacks; i++) expect(applyPerk(f, 'quick_feet')).toBe(true);
    expect(applyPerk(f, 'quick_feet')).toBe(false);
    expect(draftOptions(f, new Rng(3)).map((p) => p.id)).not.toContain('quick_feet');

    for (const perk of PERK_LIST) {
      while (applyPerk(f, perk.id)) {
        /* fill to cap */
      }
    }
    const exhausted = draftOptions(f, new Rng(4));
    expect(exhausted.every((p) => p.id === 'vitality')).toBe(true);
  });
});

describe('PvP perk × weapon interaction matrix', () => {
  it('every weapon damages a target with every perk equipped', () => {
    const c = ARENA_CENTER.foundry;
    for (const w of Object.values(WEAPONS)) {
      for (const perk of PERK_LIST) {
        const { match, a, b } = arena(perk.id);
        a.body.x = c.x;
        a.body.y = c.y;
        b.body.x = c.x + 30;
        b.body.y = c.y;
        const f = match.fighterById(a.id)!;
        f.weaponId = w.id;
        f.ammo = 99;
        f.reload = 0;
        f.fireCd = 0;
        f.p.aim = 0;
        tryFire(match, f);
        match.step(0.5);
        expect(b.hp, `${w.id} + ${perk.id}`).toBeLessThan(b.maxHp);
      }
    }
  });
});
