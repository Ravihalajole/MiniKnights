import {
  BOSS,
  BTN,
  CLASSES,
  DT,
  EV,
  TILE_SIZE,
  Tile,
  buildDungeon,
  makeBody,
  type ClassId,
} from '@shared';
import { CoopMatch } from '../src/room/coop/coopmatch';
import { breakPillar, damageBoss } from '../src/room/coop/boss';
import { damageEnemy } from '../src/room/coop/enemy';
import type { PlayerEnt } from '../src/room/state';

function player(id: number, classId: ClassId, name: string): PlayerEnt {
  return {
    id,
    token: `t${id}`,
    name,
    classId,
    ready: true,
    connected: true,
    ping: 0,
    slot: id - 1,
    conn: null,
    body: makeBody(0, 0),
    aim: 0,
    hp: CLASSES[classId].maxHp,
    maxHp: CLASSES[classId].maxHp,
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

function makeRun(seed = 4242, ids: ClassId[] = ['knight', 'wizard']) {
  const floor = buildDungeon(seed, 1);
  const players = ids.map((c, i) => player(i + 1, c, `P${i + 1}`));
  const match = new CoopMatch(floor, players, seed, 0);
  return { floor, players, match };
}

describe('co-op dungeon match', () => {
  it('starts in the start room with a co-op snapshot and a walkable spawn', () => {
    const { floor, players, match } = makeRun();
    const start = match.start();
    expect(start.mode).toBe('coop');
    expect(start.floor).toBe(1);
    expect(start.mapId).toBe(floor.id);
    expect(players.every((p) => match.collision.canOccupy(p.body.x, p.body.y))).toBe(true);
    const run = match.runFor(players[0]!);
    expect(run.roomType).toBe('start');
    expect(run.party).toHaveLength(2);
    expect(run.result).toBeNull();
    expect(match.entsFor(players[0]!).filter((e) => e[1] === 1)).toHaveLength(2);
  });

  it('locks the door, spawns waves and unlocks once the room is cleared', () => {
    const { floor, players, match } = makeRun(90210);
    const room = floor.rooms.find((r) => r.type === 'combat' || r.type === 'gauntlet');
    expect(room).toBeTruthy();
    const p = players[0]!;
    p.body.x = (room!.x + room!.w / 2) * 32;
    p.body.y = (room!.y + room!.h / 2) * 32;

    match.step(DT);
    const run = match.runFor(p);
    expect(run.roomId).toBe(room!.id);
    expect(run.doorMask).toBeGreaterThan(0);
    expect(match.collision.lockedMask).toBe(run.doorMask);

    let guard = 0;
    while (!match.cleared[room!.id] && guard++ < 2400) {
      for (const e of [...match.enemies]) match.damageEnemy(e, 999, e.x, e.y, p.id);
      match.step(DT);
    }
    expect(match.cleared[room!.id]).toBe(true);
    expect(match.collision.lockedMask).toBe(0);
    expect(match.runFor(p).objective).toBeTruthy();
    expect(match.events.some((e) => e[0] === EV.RoomClear)).toBe(true);
  });

  it('offers three weapon choices from a chest and equips the pick', () => {
    const { floor, players, match } = makeRun(777);
    const p = players[0]!;
    const chest = floor.props.find((prop) => prop.kind === 'chest');
    expect(chest).toBeTruthy();
    p.body.x = chest!.x + chest!.w / 2;
    p.body.y = chest!.y + chest!.h / 2;
    match.queueInput(p, { seq: 1, mx: 0, my: 0, ax: 0, ay: 0, btn: BTN.INTERACT, dt: 1 });
    match.step(DT);
    const pending = match.takeChoices();
    expect(pending).toHaveLength(1);
    expect(pending[0]!.items).toHaveLength(3);
    const pick = pending[0]!.items[1]!;
    match.choose(p, 1);
    expect(p.weaponSlots[0]).toBe(pick.id);
    expect(match.takeChoices()).toHaveLength(0);
  });

  it('revives a downed teammate after the hold time', () => {
    const { players, match } = makeRun(31);
    const down = players[0]!;
    const helper = players[1]!;
    helper.body.x = down.body.x + 18;
    helper.body.y = down.body.y;
    match.damagePlayer(down, 999, down.body.x, down.body.y, 999);
    expect(down.downed).toBe(true);
    expect(down.alive).toBe(false);

    let seq = 0;
    for (let i = 0; i < 220 && down.downed; i++) {
      helper.body.x = down.body.x + 18;
      helper.body.y = down.body.y;
      match.queueInput(helper, {
        seq: ++seq, mx: 0, my: 0, ax: 0, ay: 0, btn: BTN.INTERACT, dt: 1,
      });
      match.step(DT);
    }
    expect(down.downed).toBe(false);
    expect(down.alive).toBe(true);
    expect(down.hp).toBe(Math.round(down.maxHp * 0.5));
    expect(helper.revives).toBe(1);
  });

  it('runs the boss shield break and ends in victory', () => {
    const { floor, players, match } = makeRun(5150);
    const p = players[0]!;
    const room = floor.rooms[match.bossRoom]!;
    p.body.x = (room.x + room.w / 2) * 32;
    p.body.y = (room.y + room.h / 2) * 32;
    match.step(DT);
    expect(match.boss).toBeTruthy();
    const boss = match.boss!;
    expect(boss.phase).toBe(1);

    boss.hp = boss.maxHp * BOSS.shieldAt - 1;
    for (let i = 0; i < 40; i++) match.step(DT);
    expect(boss.shieldUntil).toBeGreaterThan(match.time);
    expect(boss.exposed.length).toBeGreaterThan(0);

    for (const id of boss.exposed) {
      const state = match.bossPillars.get(id)!;
      state.hp = 0;
      breakPillar(match, id);
    }
    expect(boss.shieldUntil).toBe(0);

    boss.hp = 1;
    damageBoss(match, boss, 999, p.id);
    match.step(DT);
    for (let i = 0; i < 120 && match.result === null; i++) match.step(DT);
    expect(match.result).toBe('victory');
    expect(match.runFor(p).result).toBe('victory');
    expect(match.runFor(p).stats).toHaveLength(2);
  });

  it('damages an enemy with a real fired bullet', () => {
    const { floor, players, match } = makeRun(1337);
    const room = floor.rooms.find((r) => r.type === 'combat')!;
    const p = players[0]!;
    const cx = (room.x + room.w / 2) * 32;
    const cy = (room.y + room.h / 2) * 32;

    // Find open floor for the shooter, then an open target 130 px away.
    const free = (x: number, y: number): boolean => match.collision.canOccupy(x, y);
    for (let r = 0; r < 420; r += 24) {
      let placed = false;
      for (let a = 0; a < 16 && !placed; a++) {
        const ang = (a / 16) * Math.PI * 2;
        const x = cx + Math.cos(ang) * r;
        const y = cy + Math.sin(ang) * r;
        if (free(x, y)) {
          p.body.x = x;
          p.body.y = y;
          placed = true;
        }
      }
      if (placed) break;
    }
    expect(free(p.body.x, p.body.y)).toBe(true);
    let aim = 0;
    let target = null as ReturnType<typeof match.addEnemy> | null;
    for (let a = 0; a < 16 && !target; a++) {
      const ang = (a / 16) * Math.PI * 2;
      const x = p.body.x + Math.cos(ang) * 130;
      const y = p.body.y + Math.sin(ang) * 130;
      if (free(x, y) && free(p.body.x + Math.cos(ang) * 24, p.body.y + Math.sin(ang) * 24)) {
        aim = ang;
        target = match.addEnemy('slime', x, y);
      }
    }
    expect(target).toBeTruthy();

    match.step(DT);
    let seq = 1;
    for (let i = 0; i < 60 && target!.hp === target!.maxHp; i++) {
      match.queueInput(p, {
        seq: seq++,
        mx: 0,
        my: 0,
        ax: Math.cos(aim),
        ay: Math.sin(aim),
        btn: BTN.FIRE | BTN.AIM_ACTIVE,
        dt: 1,
      });
      match.step(DT);
    }
    expect(target!.hp).toBeLessThan(target!.maxHp);
  });

  it('reopens a room the party left before clearing it', () => {
    const { floor, players, match } = makeRun(5150);
    const room = floor.rooms.find((r) => r.type === 'combat' || r.type === 'gauntlet')!;
    const start = floor.rooms[floor.startRoom]!;
    const p = players[0]!;
    p.body.x = (room.x + room.w / 2) * 32;
    p.body.y = (room.y + room.h / 2) * 32;
    match.step(DT);
    expect(match.runFor(p).doorMask).toBeGreaterThan(0);

    // Shove the party back to the start room, as a body squeezed out of a
    // sealing door would be.
    p.body.x = (start.x + start.w / 2) * 32;
    p.body.y = (start.y + start.h / 2) * 32;
    match.step(DT);
    expect(match.collision.lockedMask).toBe(0);
    expect(match.enemies.filter((e) => !e.dead)).toHaveLength(0);
    expect(match.runFor(p).roomId).toBe(start.id);

    // Walking back in restarts the encounter.
    p.body.x = (room.x + room.w / 2) * 32;
    p.body.y = (room.y + room.h / 2) * 32;
    match.step(DT);
    expect(match.runFor(p).doorMask).toBeGreaterThan(0);
  });

  it('waits for a body in the doorway before sealing a room', () => {
    const { floor, players, match } = makeRun(6120);
    const room = floor.rooms.find((r) => r.type === 'combat' || r.type === 'gauntlet')!;
    const door = floor.doors.find((d) => d.roomA === room.id || d.roomB === room.id)!;
    const p = players[0]!;
    const roomCx = (room.x + room.w / 2) * 32;
    const roomCy = (room.y + room.h / 2) * 32;
    const doorCx = door.x + door.w / 2;
    const doorCy = door.y + door.h / 2;
    // Ten pixels inside the room from the slab: the body still touches it.
    if (door.w > door.h) {
      p.body.x = doorCx;
      p.body.y = roomCy < doorCy ? door.y - 10 : door.y + door.h + 10;
    } else {
      p.body.y = doorCy;
      p.body.x = roomCx < doorCx ? door.x - 10 : door.x + door.w + 10;
    }
    match.step(DT);
    expect(match.runFor(p).roomId).toBe(room.id);
    expect(match.collision.lockedMask).toBe(0);

    p.body.x = roomCx;
    p.body.y = roomCy;
    match.step(DT);
    expect(match.collision.lockedMask).toBeGreaterThan(0);
  });

  it('ends in defeat when every player is down', () => {
    const { players, match } = makeRun(88);
    for (const p of players) match.damagePlayer(p, 999, p.body.x, p.body.y, 999);
    expect(match.result).toBe('defeat');
    expect(match.runFor(players[0]!).result).toBe('defeat');
  });

  it('gives every party member one blessing at the same shrine', () => {
    const { floor, players, match } = makeRun(2024);
    const shrine = floor.props.find((p) => p.kind === 'shrine');
    expect(shrine).toBeTruthy();
    for (const p of players) {
      p.body.x = shrine!.x + 16;
      p.body.y = shrine!.y + 16;
    }
    const interact = (p: (typeof players)[number], seq: number): void => {
      match.queueInput(p, { seq, mx: 0, my: 0, ax: 0, ay: 0, btn: BTN.INTERACT, dt: 1 });
      match.step(DT);
    };

    interact(players[0]!, 1);
    const first = match.takeChoices();
    expect(first).toHaveLength(1);
    match.choose(players[0]!, 0);
    expect(players[0]!.blessings).toHaveLength(1);

    // The shrine is still open for the second knight.
    interact(players[1]!, 2);
    const second = match.takeChoices();
    expect(second).toHaveLength(1);
    match.choose(players[1]!, 1);
    expect(players[1]!.blessings).toHaveLength(1);

    // A second attempt by the same knight is refused.
    interact(players[0]!, 3);
    expect(match.takeChoices()).toHaveLength(0);
  });

  it('reports revive-hold progress in the party state', () => {
    const { players, match } = makeRun(404);
    const down = players[0]!;
    const helper = players[1]!;
    match.damagePlayer(down, 999, down.body.x, down.body.y, 999);
    helper.body.x = down.body.x + 18;
    helper.body.y = down.body.y;
    let seq = 0;
    for (let i = 0; i < 30; i++) {
      helper.body.x = down.body.x + 18;
      helper.body.y = down.body.y;
      match.queueInput(helper, { seq: ++seq, mx: 0, my: 0, ax: 0, ay: 0, btn: BTN.INTERACT, dt: 1 });
      match.step(DT);
    }
    const row = match.runFor(helper).party.find((p) => p.id === down.id)!;
    expect(row.downed).toBe(true);
    expect(row.reviveProgress).toBeGreaterThan(0);
    expect(row.reviveProgress).toBeLessThanOrEqual(1);
  });

  it('moves through all three boss phases and ends in victory', () => {
    const { floor, players, match } = makeRun(31337);
    const p = players[0]!;
    const room = floor.rooms[match.bossRoom]!;
    p.body.x = (room.x + room.w / 2) * 32;
    p.body.y = (room.y + room.h / 2) * 32;
    match.step(DT);
    const boss = match.boss!;
    for (let i = 0; i < 45; i++) match.step(DT);
    expect(boss.phase).toBe(1);

    boss.hp = boss.maxHp * 0.6;
    match.step(DT);
    expect(boss.phase).toBe(2);
    expect(match.events.some((e) => e[0] === EV.BossPhase && e[3] === 2)).toBe(true);

    boss.hp = boss.maxHp * 0.25;
    match.step(DT);
    expect(boss.phase).toBe(3);

    boss.hp = 1;
    damageBoss(match, boss, 999, p.id);
    expect(match.events.some((e) => e[0] === EV.BossDeath)).toBe(true);
    for (let i = 0; i < 120 && match.result === null; i++) match.step(DT);
    expect(match.result).toBe('victory');
  });

  it('keeps slime splits on walkable floor next to a wall', () => {
    const { floor, players, match } = makeRun(777);
    let spot: { x: number; y: number } | null = null;
    for (let ty = 1; ty < floor.height - 1 && !spot; ty++) {
      for (let tx = 1; tx < floor.width - 1 && !spot; tx++) {
        const i = ty * floor.width + tx;
        if (floor.tiles[i] !== Tile.Floor || floor.tiles[i + 1] !== Tile.Wall) continue;
        const x = (tx + 1) * TILE_SIZE - 13;
        const y = ty * TILE_SIZE + TILE_SIZE / 2;
        if (match.collision.canOccupyRadius(x, y, 12)) spot = { x, y };
      }
    }
    expect(spot).toBeTruthy();
    const slime = match.addEnemy('slime', spot!.x, spot!.y);
    slime.spawnAt = 0;
    slime.hp = 1;
    damageEnemy(match, slime, 999, spot!.x, spot!.y, players[0]!.id);
    const minions = match.enemies.filter((e) => e.minion);
    expect(minions).toHaveLength(2);
    for (const m of minions) {
      expect(match.collision.canOccupyRadius(m.x, m.y, m.radius)).toBe(true);
    }
  });

  it('retires a player whose reconnect window expired so the run can end', () => {
    const { players, match } = makeRun(6060);
    match.playerLeft(players[0]!);
    expect(players[0]!.out).toBe(true);
    expect(players[0]!.alive).toBe(false);
    expect(match.result).toBeNull();
    match.playerLeft(players[1]!);
    expect(match.result).toBe('defeat');
  });
});
