import {
  ARENA,
  ARENA_CENTER,
  ARENA_IDS,
  BTN,
  BUSH_REVEAL_TIME,
  CHASM_DAMAGE,
  DT,
  DUCK_HP,
  DUCK_RESPAWN_TIME,
  ENT,
  ENT_FLAG,
  EV,
  POND_EDGE_DAMAGE,
  TILE_SIZE,
  Tile,
  WEAPONS,
  buildArena,
  faunaPoseAt,
  isChasmEdge,
  makeBody,
  skillStats,
} from '@shared';
import { ArenaMatch } from '../src/room/arena/arenaMatch';
import type { PlayerEnt } from '../src/room/state';

function player(id: number, skill: number, name: string): PlayerEnt {
  return {
    id,
    token: `t${id}`,
    name,
    look: 0,
    skill,
    ready: true,
    connected: true,
    ping: 0,
    lagMs: 0,
    slot: id - 1,
    conn: null,
    body: makeBody(0, 0),
    aim: 0,
    hp: skillStats(skill).maxHp,
    maxHp: skillStats(skill).maxHp,
    alive: true,
    respawnAt: 0,
    respawns: 0,
    kills: 0,
    deaths: 0,
    ammo: 12,
    reloadTimer: 0,
    fireCd: 0,
    firing: false,
    lastSeq: 0,
    ackSeq: 0,
    lastInputAt: 0,
    input: null,
    downed: false,
    out: false,
    bleedAt: 0,
    reviveProgress: 0,
    interactHeld: false,
    weaponSlots: ['pistol', 'pistol'],
    activeSlot: 0,
    ammoSlots: [12, 12],
    reloadSlots: [0, 0],
    blessings: [],
    damageDealt: 0,
    shotsFired: 0,
    shotsHit: 0,
    revives: 0,
    goldGained: 0,
  };
}

function four(): { match: ArenaMatch; ps: PlayerEnt[] } {
  const ps = [player(1, 0, 'A'), player(2, 1, 'B'), player(3, 2, 'C'), player(4, 3, 'D')];
  const match = new ArenaMatch(buildArena('foundry'), ps, 42, 0, 'foundry');
  match.skipIntro();
  return { match, ps };
}

/** A minimal input command; only the fields ArenaMatch reads are set. */
function input(seq: number, btn = 0): {
  seq: number;
  mx: number;
  my: number;
  ax: number;
  ay: number;
  btn: number;
  dt: number;
} {
  return { seq, mx: 0, my: 0, ax: 1, ay: 0, btn, dt: 1 };
}

function finishRound(match: ArenaMatch): void {
  const alive = match.fighters.filter((f) => f.alive && !f.out);
  for (const f of alive.slice(1)) match.damage(f, 999, alive[0]!.p.id, f.p.body.x, f.p.body.y);
}

describe('ArenaMatch — round and match flow', () => {
  it('holds a 3 s intro with spawn shields before the fight', () => {
    const ps = [player(1, 0, 'A'), player(2, 1, 'B')];
    const match = new ArenaMatch(buildArena('foundry'), ps, 42, 0, 'foundry');
    expect(match.phase).toBe('intro');
    // Both clients are live (their scenes send input), so the countdown runs.
    match.queueInput(ps[0]!, input(1));
    match.queueInput(ps[1]!, input(1));
    match.step(ARENA.introSeconds - 0.2);
    expect(match.phase).toBe('intro');
    expect(match.fighters[0]!.shield).toBeGreaterThan(0);
    match.step(0.3);
    expect(match.phase).toBe('fight');
    for (const f of match.fighters) {
      expect(match.collision.canOccupy(f.p.body.x, f.p.body.y)).toBe(true);
    }
  });

  it('waits for a still-loading joiner before starting the intro countdown', () => {
    const ps = [player(1, 0, 'A'), player(2, 1, 'B')];
    const match = new ArenaMatch(buildArena('park'), ps, 42, 0, 'park');
    // Only the host's scene is alive: the guest phone is still loading art.
    match.step(1);
    match.queueInput(ps[0]!, input(1));
    match.step(5);
    expect(match.phase).toBe('intro');
    // The countdown has not moved and the spawn shields are still intact.
    expect(match.pvpFor(ps[0]!).introMs).toBeGreaterThan(2500);
    for (const f of match.fighters) expect(f.shield).toBeGreaterThan(3);
    // The guest's first command releases the countdown for both players.
    match.queueInput(ps[1]!, input(1));
    match.step(ARENA.introSeconds + 0.1);
    expect(match.phase).toBe('fight');
  });

  it('gives a reconnecting client spawn protection from its first input', () => {
    const { match, ps } = four();
    match.playerLeft(ps[3]!);
    match.playerBack(ps[3]!);
    const f = match.fighterById(ps[3]!.id)!;
    expect(f.awaitInputUntil).toBeGreaterThan(match.time);
    // The shield is held while the reconnected phone reloads the arena.
    match.step(5);
    expect(f.shield).toBeGreaterThan(0);
    match.queueInput(ps[3]!, input(1));
    expect(f.awaitInputUntil).toBe(0);
    expect(f.shield).toBeGreaterThanOrEqual(ARENA.spawnShieldSeconds - 0.05);
  });

  it('plays five rounds to a first-to-5 match and declares the winner', () => {
    const { match, ps } = four();
    for (let round = 1; round <= ARENA.firstTo; round++) {
      finishRound(match);
      expect(match.phase).toBe('result');
      match.step(ARENA.resultSeconds + 0.1);
      if (round < ARENA.firstTo) {
        expect(match.phase).toBe('draft');
        for (let pick = 0; pick < 4; pick++) {
          const state = match.pvpFor(ps[0]!);
          expect(state.draft).not.toBeNull();
          const id = state.draft!.order[state.draft!.current]!;
          const f = match.fighterById(id)!;
          match.choose(f.p, 0);
        }
        match.step(DT);
        expect(match.phase).toBe('intro');
        match.skipIntro();
      }
    }
    expect(match.finished).toBe(true);
    expect(match.phase).toBe('matchEnd');
    expect(match.winnerId).toBe(1);
    expect(match.fighters[0]!.score).toBe(ARENA.firstTo);
  });

  it('freezes the final kill for 1.2 s at the slow-motion scale', () => {
    const { match, ps } = four();
    finishRound(match);
    expect(match.slowmo).toBeCloseTo(ARENA.slowmoSeconds);
    expect(match.pvpFor(ps[0]!).slowmoMs).toBeGreaterThan(1000);
    expect(match.events.some((e) => e[0] === EV.Slowmo)).toBe(true);
    expect(match.finalKill).not.toBeNull();
    match.step(ARENA.slowmoSeconds + 0.05);
    expect(match.slowmo).toBe(0);
  });

  it('orders the draft by reverse elimination (last out picks first)', () => {
    const { match, ps } = four();
    for (const id of [2, 3, 4]) {
      const f = match.fighterById(id)!;
      match.damage(f, 999, ps[0]!.id, f.p.body.x, f.p.body.y);
    }
    match.step(ARENA.resultSeconds + 0.1);
    const draft = match.pvpFor(ps[0]!).draft;
    expect(draft?.order).toEqual([4, 3, 2, 1]);
    expect(draft?.current).toBe(0);
  });

  it('auto-picks the first card after 12 s so a sleeping phone cannot stall', () => {
    const { match, ps } = four();
    for (const id of [2, 3, 4]) {
      const f = match.fighterById(id)!;
      match.damage(f, 999, ps[0]!.id, f.p.body.x, f.p.body.y);
    }
    match.step(ARENA.resultSeconds + 0.1);
    expect(match.phase).toBe('draft');
    const before = match.pvpFor(ps[0]!).draft!.picked;
    match.step(ARENA.draftSeconds + 0.1);
    const after = match.pvpFor(ps[0]!).draft!.picked;
    expect(after).toBeGreaterThan(before);
  });

  it('ends a round immediately when a player disconnects, and can finish 1v0', () => {
    const ps = [player(1, 0, 'A'), player(2, 1, 'B')];
    const match = new ArenaMatch(buildArena('ruins'), ps, 7, 0, 'ruins');
    match.skipIntro();
    match.playerLeft(ps[1]!);
    expect(match.pvpFor(ps[0]!).alive).toBe(1);
    expect(match.phase).toBe('result');
    match.step(ARENA.resultSeconds + 0.1);
    expect(match.finished).toBe(true);
    expect(match.winnerId).toBe(1);
  });
});

describe('ArenaMatch — crates, dash and hazards', () => {
  it('cycles a crate: 2 s tell, 15 s ready, then a new tell', () => {
    const { match } = four();
    match.crate.state = 'tell';
    match.crate.timer = ARENA.crateTellSeconds;
    match.step(ARENA.crateTellSeconds + 0.05);
    expect(match.crate.state).toBe('ready');
    expect(match.crate.timer).toBeGreaterThan(ARENA.crateEverySeconds - 1);
    match.step(ARENA.crateEverySeconds + 0.05);
    expect(match.crate.state).toBe('tell');
    expect(match.crate.timer).toBeGreaterThan(0);
  });

  it('grants a power weapon from a normal crate', () => {
    const { match } = four();
    const f = match.fighters[0]!;
    match.crate.state = 'ready';
    match.crate.timer = 10;
    match.crate.mimic = false;
    f.p.body.x = match.crate.x;
    f.p.body.y = match.crate.y;
    match.step(DT);
    expect(f.weaponId).not.toBe('pistol');
    expect(f.ammo).toBe(WEAPONS[f.weaponId]!.mag);
  });

  it('makes a mimic bite for 30 HP and drop a random weapon', () => {
    const { match } = four();
    const f = match.fighters[0]!;
    match.crate.state = 'ready';
    match.crate.timer = 10;
    match.crate.mimic = true;
    f.p.body.x = match.crate.x;
    f.p.body.y = match.crate.y;
    const hp = f.p.hp;
    match.step(DT);
    expect(f.p.hp).toBe(hp - ARENA.mimicBite);
    expect(f.weaponId).not.toBe('pistol');
    expect(match.events.some((e) => e[0] === EV.Mimic)).toBe(true);
  });

  it('bumps a fighter with a Park duck and emits a quack', () => {
    const ps = [player(1, 0, 'A'), player(2, 1, 'B')];
    const match = new ArenaMatch(buildArena('park'), ps, 3, 0, 'park');
    match.skipIntro();
    const f = match.fighters[0]!;
    const duck = match.fauna[6]!;
    const pose = faunaPoseAt(duck, match.time + DT);
    f.p.body.x = pose.x;
    f.p.body.y = pose.y;
    f.p.body.iframe = 0;
    const hp = f.p.hp;
    match.step(DT);
    expect(f.p.hp).toBe(hp - duck.damage);
    expect(match.events.some((e) => e[0] === EV.Quack && e[3] === f.p.id)).toBe(true);
    expect(Math.hypot(f.p.body.vx, f.p.body.vy)).toBeGreaterThan(100);
  });

  it('shoots a duck down and brings it back on its path', () => {
    const ps = [player(1, 0, 'A'), player(2, 1, 'B')];
    const match = new ArenaMatch(buildArena('park'), ps, 5, 0, 'park');
    match.skipIntro();
    const shooter = match.fighters[0]!;
    shooter.p.body.x = 768;
    shooter.p.body.y = 800;
    const duck = match.fauna[0]!;
    const pose = faunaPoseAt(duck, match.time);
    match.bullets.push({
      id: 1,
      owner: shooter.p.id,
      x: pose.x - 40,
      y: pose.y,
      vx: 1200,
      vy: 0,
      life: 1,
      damage: DUCK_HP,
      knockback: 0,
      bounces: 0,
      pierce: 0,
      ricochet: false,
      color: 0,
      lag: 0,
    });
    for (let i = 0; i < 4 && match.duckStates[0]!.deadUntil === 0; i++) match.step(DT);

    expect(match.duckStates[0]!.deadUntil).toBeGreaterThan(0);
    expect(match.events.some((e) => e[0] === EV.DuckDown && e[4] === 7000)).toBe(true);
    // A downed duck leaves the snapshot, so clients sweep its sprite.
    const ents = match.entsFor(ps[0]!);
    expect(ents.some((e) => e[0] === 7000 && e[1] === ENT.Duck)).toBe(false);

    // It returns at full health once the timer runs out.
    for (let i = 0; i < Math.ceil((DUCK_RESPAWN_TIME + 0.2) / DT); i++) match.step(DT);
    expect(match.duckStates[0]!.hp).toBe(DUCK_HP);
    expect(match.entsFor(ps[0]!).some((e) => e[0] === 7000 && e[1] === ENT.Duck)).toBe(true);
  });

  it('chips at the pond rim but drowns a knight who wades inward', () => {
    const ps = [player(1, 0, 'A'), player(2, 1, 'B')];
    const match = new ArenaMatch(buildArena('park'), ps, 9, 0, 'park');
    match.skipIntro();
    let edge: { x: number; y: number } | null = null;
    let deep: { x: number; y: number } | null = null;
    for (let y = 1; y < match.map.height - 1 && (!edge || !deep); y++) {
      for (let x = 1; x < match.map.width - 1; x++) {
        if ((match.map.tiles[y * match.map.width + x] ?? Tile.Wall) !== Tile.Chasm) continue;
        if (isChasmEdge(match.map, x, y)) edge ??= { x, y };
        else deep ??= { x, y };
      }
    }
    expect(edge).not.toBeNull();
    expect(deep).not.toBeNull();

    const wader = match.fighters[0]!;
    wader.p.body.x = edge!.x * TILE_SIZE + 16;
    wader.p.body.y = edge!.y * TILE_SIZE + 16;
    const hp = wader.p.hp;
    match.step(DT);
    expect(wader.alive).toBe(true);
    expect(wader.p.hp).toBe(hp - POND_EDGE_DAMAGE);
    expect(wader.slowMul).toBeLessThan(1);

    const swimmer = match.fighters[1]!;
    swimmer.shield = 0;
    swimmer.p.body.x = deep!.x * TILE_SIZE + 16;
    swimmer.p.body.y = deep!.y * TILE_SIZE + 16;
    match.step(DT);
    expect(swimmer.alive).toBe(false);
    expect(swimmer.p.hp).toBe(0);
  });

  it('shoves a nearby player with a dash and wall-slams them for 6', () => {
    const { match } = four();
    const a = match.fighters[0]!;
    const b = match.fighters[1]!;
    a.p.body.x = 70;
    a.p.body.y = 300;
    b.p.body.x = 42;
    b.p.body.y = 300;
    const hp = b.p.hp;
    match.queueInput(a.p, { seq: 1, mx: -1, my: 0, ax: -1, ay: 0, btn: 2, dt: 1 });
    a.p.lastInputAt = match.time;
    match.step(DT);
    expect(match.events.some((e) => e[0] === EV.Shove)).toBe(true);
    expect(hp - b.p.hp).toBe(ARENA.wallSlamDamage);
    expect(b.shoveBy).toBe(0);
  });

  it('shoves on open floor without wall damage', () => {
    const { match } = four();
    const a = match.fighters[0]!;
    const b = match.fighters[1]!;
    const c = ARENA_CENTER.foundry;
    a.p.body.x = c.x + 60;
    a.p.body.y = c.y;
    b.p.body.x = c.x + 32;
    b.p.body.y = c.y;
    const hp = b.p.hp;
    match.queueInput(a.p, { seq: 1, mx: -1, my: 0, ax: -1, ay: 0, btn: 2, dt: 1 });
    a.p.lastInputAt = match.time;
    match.step(DT);
    expect(match.events.some((e) => e[0] === EV.Shove)).toBe(true);
    expect(b.p.hp).toBe(hp);
    expect(b.shoveBy).toBe(a.p.id);
    expect(Math.abs(b.p.body.vx)).toBeGreaterThan(200);
  });

  it('hurts a chasm fall and climbs back out instead of instant-killing', () => {
    const ps = [player(1, 0, 'A'), player(2, 1, 'B')];
    const match = new ArenaMatch(buildArena('ruins'), ps, 11, 0, 'ruins');
    match.skipIntro();
    const f = match.fighters[0]!;
    f.p.body.x = 19 * TILE_SIZE + 16;
    f.p.body.y = 14 * TILE_SIZE + 16;
    const hp = f.p.hp;
    match.step(DT);
    expect(f.alive).toBe(true);
    expect(f.p.hp).toBe(hp - CHASM_DAMAGE);
    const tx = Math.floor(f.p.body.x / TILE_SIZE);
    const ty = Math.floor(f.p.body.y / TILE_SIZE);
    expect(match.map.tiles[ty * match.map.width + tx]).not.toBe(Tile.Chasm);
  });

  it('credits a lava kill to the last attacker', () => {
    const { match } = four();
    const victim = match.fighters[0]!;
    const killer = match.fighters[1]!;
    victim.p.body.x = 19.5 * TILE_SIZE;
    victim.p.body.y = 30.5 * TILE_SIZE;
    victim.p.hp = 5;
    victim.lastHitBy = killer.p.id;
    victim.lastHitAt = match.time;
    match.step(0.2);
    expect(victim.alive).toBe(false);
    expect(killer.kills).toBe(1);
    expect(victim.deaths).toBe(1);
  });

  it('credits a dash shove into lava to the dasher', () => {
    const { match } = four();
    const a = match.fighters[0]!;
    const b = match.fighters[1]!;
    a.p.body.x = 23.5 * TILE_SIZE;
    a.p.body.y = 30.5 * TILE_SIZE;
    b.p.body.x = 22.5 * TILE_SIZE;
    b.p.body.y = 30.5 * TILE_SIZE;
    b.p.hp = 5;
    match.queueInput(a.p, { seq: 1, mx: -1, my: 0, ax: -1, ay: 0, btn: 2, dt: 1 });
    a.p.lastInputAt = match.time;
    match.step(DT);
    expect(b.p.body.x).toBeLessThan(22.5 * TILE_SIZE);
    match.step(0.2);
    expect(b.alive).toBe(false);
    expect(a.kills).toBe(1);
  });

  it('sudden-death invaders damage every nearby survivor', () => {
    const { match } = four();
    const a = match.fighters[0]!;
    const b = match.fighters[1]!;
    a.p.body.x = 310;
    a.p.body.y = 300;
    b.p.body.x = 290;
    b.p.body.y = 300;
    const hpA = a.p.hp;
    const hpB = b.p.hp;
    match.invaders.push(
      { id: 8001, x: 320, y: 300, hp: 45, maxHp: 45, fireCd: 0, targetId: 0 },
      { id: 8002, x: 280, y: 300, hp: 45, maxHp: 45, fireCd: 0, targetId: 0 },
    );
    match.step(0.2);
    expect(a.p.hp).toBeLessThan(hpA);
    expect(b.p.hp).toBeLessThan(hpB);
  });
});

describe('ArenaMatch — input fairness', () => {
  it('keeps a held trigger firing when a tick arrives without a command', () => {
    const { match } = four();
    const f = match.fighterById(1)!;
    f.weaponId = 'hornet_smg';
    f.ammo = 40;
    const shots = (): number => match.events.filter((e) => e[0] === EV.Shot && e[4] === 1).length;
    match.queueInput(f.p, input(1, BTN.FIRE));
    match.step(DT);
    expect(shots()).toBe(1);
    // A jittered tick with no command must not throw away the held trigger.
    f.fireCd = 0;
    match.step(DT);
    expect(shots()).toBe(2);
    // Once the grace expires, silence stops the shots.
    f.fireCd = 0;
    match.step(0.2);
    expect(shots()).toBe(2);
  });

  it('does not re-aim a held burst on a tick without a command', () => {
    const { match, ps } = four();
    const f = match.fighterById(1)!;
    const target = match.fighterById(2)!;
    f.weaponId = 'hornet_smg';
    f.ammo = 40;
    // The enemy sits ~20° off the crosshair, inside the 55° auto-aim cone. It
    // must not steal the aim just because one tick arrives without a command.
    target.p.body.x = f.p.body.x + Math.cos(0.35) * 100;
    target.p.body.y = f.p.body.y + Math.sin(0.35) * 100;

    const angles: number[] = [];
    const seen = new Set<number>();
    const collect = (): void => {
      for (const b of match.bullets) {
        if (seen.has(b.id)) continue;
        seen.add(b.id);
        angles.push(Math.atan2(b.vy, b.vx));
      }
    };
    // 30 Hz input on a display whose frame time is not a whole number of
    // ticks: every other tick arrives empty while the trigger stays held.
    for (let i = 0; i < 12; i++) {
      if (i % 2 === 0) match.queueInput(ps[0]!, input(i + 1, BTN.FIRE | BTN.AIM_ACTIVE));
      match.step(DT);
      collect();
    }
    expect(angles.length).toBeGreaterThan(2);
    // Every shot stays inside the SMG's ±3.5° spread of the requested heading.
    for (const a of angles) expect(Math.abs(a)).toBeLessThan(0.08);
  });

  it('never bends the facing toward an enemy without an aim command', () => {
    const { match } = four();
    const f = match.fighterById(1)!;
    const enemy = match.fighterById(2)!;
    // Enemy straight above, well inside the old auto-aim cone and range.
    enemy.p.body.x = f.p.body.x;
    enemy.p.body.y = f.p.body.y - 100;

    match.queueInput(f.p, input(1, BTN.AIM_ACTIVE));
    match.step(DT);
    expect(f.p.aim).toBeCloseTo(0, 6);

    // A command that is moving but not aiming must leave the gun where it was,
    // even though its aim axis now points at the enemy.
    match.queueInput(f.p, { ...input(2), ax: 0, ay: -1 });
    match.step(DT);
    expect(f.p.aim).toBeCloseTo(0, 6);
  });
});

describe('ArenaMatch — sudden death', () => {
  it('telegraphs and turns the outer ring into lava, then spawns monsters and pulses', () => {
    const { match } = four();
    match.advance(ARENA.suddenStartSeconds);
    match.step(DT);
    expect(match.phase).toBe('sudden');
    expect(match.events.some((e) => e[0] === EV.Crumble && e[3] === 0)).toBe(true);

    match.step(1.2);
    const lavaCount = [...match.map.tiles].filter((t) => t === Tile.Lava).length;
    expect(lavaCount).toBeGreaterThan(20);
    expect(match.events.some((e) => e[0] === EV.Crumble && e[3] === 1)).toBe(true);

    match.advance(ARENA.monsterSeconds - match.roundTime + 0.1);
    match.step(DT);
    expect(match.invaders.length).toBe(3);

    match.advance(ARENA.pulseSeconds - match.roundTime + 0.1);
    match.step(DT);
    expect(match.events.some((e) => e[0] === EV.Pulse && e[3] === ARENA.pulseDamage)).toBe(true);
  });
});

describe('PvP balance', () => {
  it('no base weapon can kill a 100 HP player faster than 0.55 s', () => {
    for (const w of Object.values(WEAPONS)) {
      // Only a few pellets from a spread weapon are expected to connect.
      const pellets = Math.min(3, w.pellets);
      const dps = w.damage * pellets * w.fireRate;
      expect(100 / dps, w.id).toBeGreaterThanOrEqual(0.55);
    }
  });

  it('keeps the crate pedestal clear of solid props', () => {
    for (const id of ARENA_IDS) {
      const map = buildArena(id);
      const c = ARENA_CENTER[id];
      for (const p of map.props) {
        if (!p.solid) continue;
        const inside = c.x >= p.x && c.x <= p.x + p.w && c.y >= p.y && c.y <= p.y + p.h;
        expect(inside, `${id} ${p.kind}#${p.id}`).toBe(false);
      }
    }
  });
});

describe('ArenaMatch — bush stealth', () => {
  /** Foundry bushes cover tiles 5..8 x 18..20; stand in the middle of one. */
  const BUSH_X = 6 * TILE_SIZE + TILE_SIZE / 2;
  const BUSH_Y = 19 * TILE_SIZE + TILE_SIZE / 2;

  function inBush(): { match: ArenaMatch; ps: PlayerEnt[]; target: PlayerEnt } {
    const { match, ps } = four();
    const target = ps[1]!;
    target.body.x = BUSH_X;
    target.body.y = BUSH_Y;
    return { match, ps, target };
  }

  function visibleTo(match: ArenaMatch, viewer: PlayerEnt, id: number): boolean {
    return match.entsFor(viewer).some((e) => e[0] === id);
  }

  it('conceals a fighter from enemies but not from its owner', () => {
    const { match, ps, target } = inBush();
    expect(visibleTo(match, ps[0]!, target.id)).toBe(false);
    expect(visibleTo(match, ps[2]!, target.id)).toBe(false);

    const own = match.entsFor(target).find((e) => e[0] === target.id);
    expect(own).toBeDefined();
    expect(own![10] & ENT_FLAG.Hidden).toBe(ENT_FLAG.Hidden);
  });

  it('reveals a fighter that shoots, then hides again', () => {
    const { match, ps, target } = inBush();
    match.queueInput(target, { seq: 1, mx: 0, my: 0, ax: 1, ay: 0, btn: BTN.FIRE, dt: 1 });
    target.lastInputAt = match.time;
    match.step(DT);

    expect(visibleTo(match, ps[0]!, target.id)).toBe(true);
    match.time += BUSH_REVEAL_TIME + 0.01;
    expect(visibleTo(match, ps[0]!, target.id)).toBe(false);
  });

  it('reveals a fighter that takes damage, then hides again', () => {
    const { match, ps, target } = inBush();
    match.damage(match.fighterById(target.id)!, 1, ps[0]!.id, target.body.x, target.body.y);

    expect(visibleTo(match, ps[0]!, target.id)).toBe(true);
    match.time += BUSH_REVEAL_TIME + 0.01;
    expect(visibleTo(match, ps[0]!, target.id)).toBe(false);
  });
});

describe('ArenaMatch — lag compensation', () => {
  function clearLine(match: ArenaMatch, gap: number): { ax: number; ay: number; bx: number; by: number } {
    const { width, height, tiles } = match.map;
    for (let ty = 2; ty < height - 2; ty++) {
      for (let tx = 2; tx < width - 2 - gap; tx++) {
        let ok = true;
        for (let i = 0; i <= gap; i++) {
          if (tiles[ty * width + tx + i] !== Tile.Floor) {
            ok = false;
            break;
          }
        }
        const ax = tx * TILE_SIZE + TILE_SIZE / 2;
        const ay = ty * TILE_SIZE + TILE_SIZE / 2;
        const bx = (tx + gap) * TILE_SIZE + TILE_SIZE / 2;
        const blocked = match.props.some(
          (p) =>
            !p.dead &&
            p.y < ay + 16 &&
            p.y + p.h > ay - 16 &&
            p.x < bx + 24 &&
            p.x + p.w > ax - 24,
        );
        if (
          ok &&
          !blocked &&
          match.collision.canOccupy(ax, ay) &&
          match.collision.canOccupy(bx, ay)
        ) {
          return { ax, ay, bx, by: ay };
        }
      }
    }
    throw new Error('no clear line on this map');
  }

  function setup(): {
    match: ArenaMatch;
    a: PlayerEnt;
    b: PlayerEnt;
    old: { x: number; y: number };
  } {
    const ps = [player(1, 0, 'A'), player(2, 1, 'B')];
    const match = new ArenaMatch(buildArena('foundry'), ps, 77, 0, 'foundry');
    match.skipIntro();
    const a = ps[0]!;
    const b = ps[1]!;
    const line = clearLine(match, 3);
    a.body.x = line.ax;
    a.body.y = line.ay;
    b.body.x = line.bx;
    b.body.y = line.by;
    // Build enough history at the old spot for a 120 ms rewind.
    for (let i = 0; i < 8; i++) match.step(DT);
    const old = { x: b.body.x, y: b.body.y };
    // Step aside so a naive current-position check would miss.
    const offsets: [number, number][] = [
      [200, -180], [200, 180], [-200, -180], [-200, 180],
      [0, 220], [0, -220], [220, 0], [-220, 0],
    ];
    const { width, tiles } = match.map;
    for (const [dx, dy] of offsets) {
      const nx = old.x + dx;
      const ny = old.y + dy;
      const tx = Math.floor(nx / TILE_SIZE);
      const ty = Math.floor(ny / TILE_SIZE);
      if (tx < 0 || ty < 0 || tx >= width || ty >= match.map.height) continue;
      if (tiles[ty * width + tx] !== Tile.Floor) continue;
      if (!match.collision.canOccupy(nx, ny)) continue;
      b.body.x = nx;
      b.body.y = ny;
      break;
    }
    return { match, a, b, old };
  }

  function fire(match: ArenaMatch, a: PlayerEnt, lagMs: number): void {
    a.lagMs = lagMs;
    match.queueInput(a, {
      seq: 1,
      mx: 0,
      my: 0,
      ax: 1,
      ay: 0,
      btn: BTN.FIRE,
      dt: 1,
      lag: lagMs,
    });
    a.lastInputAt = match.time;
  }

  it('rewinds a fighter to where it stood a moment ago', () => {
    const { match, b, old } = setup();
    const at = match.positionAt(match.fighterById(b.id)!, 120);
    expect(at.x).toBeCloseTo(old.x, 0);
    expect(at.y).toBeCloseTo(old.y, 0);
  });

  it('lands a shot that the shooter aimed at the old position', () => {
    const { match, a, b } = setup();
    const f = match.fighterById(b.id)!;
    const hp = f.p.hp;
    fire(match, a, 160);
    for (let i = 0; i < 10; i++) match.step(DT);
    expect(f.p.hp).toBeLessThan(hp);
  });

  it('misses without the rewind, proving the shot used the past position', () => {
    const { match, a, b } = setup();
    const f = match.fighterById(b.id)!;
    const hp = f.p.hp;
    fire(match, a, 0);
    for (let i = 0; i < 10; i++) match.step(DT);
    expect(f.p.hp).toBe(hp);
  });
});
