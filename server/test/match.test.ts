import {
  BTN,
  CLASSES,
  DT,
  EV,
  PLAYER_MAX_HP,
  buildFoundry,
  makeBody,
  makeMapCollision,
  type ClassId,
} from '@shared';
import { Match } from '../src/room/match';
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
  };
}

describe('authoritative match', () => {
  const map = buildFoundry();
  const collision = makeMapCollision(map);

  it('spawns every player on a walkable tile', () => {
    const a = player(1, 'knight', 'A');
    const b = player(2, 'wizard', 'B');
    const match = new Match(map, [a, b], 7, 0);
    expect(collision.canOccupy(a.body.x, a.body.y)).toBe(true);
    expect(collision.canOccupy(b.body.x, b.body.y)).toBe(true);
    expect(a.hp).toBe(CLASSES.knight.maxHp);
    expect(match.start().players).toHaveLength(2);
  });

  it('applies pistol damage, kills and respawns after 2 s', () => {
    const a = player(1, 'knight', 'A');
    const b = player(2, 'wizard', 'B');
    const match = new Match(map, [a, b], 11, 0);
    a.body.x = 700;
    a.body.y = 400;
    b.body.x = 800;
    b.body.y = 400;
    expect(collision.canOccupy(a.body.x, a.body.y)).toBe(true);
    expect(collision.canOccupy(b.body.x, b.body.y)).toBe(true);

    for (let i = 0; i < 150 && b.alive; i++) {
      match.queueInput(a, {
        seq: i + 1,
        mx: 0,
        my: 0,
        ax: 1,
        ay: 0,
        btn: BTN.FIRE | BTN.AIM_ACTIVE,
        dt: 1,
      });
      match.step(DT);
    }
    expect(b.alive).toBe(false);
    expect(b.hp).toBe(0);
    expect(b.deaths).toBe(1);
    expect(a.kills).toBe(1);
    expect(match.events.some((e) => e[0] === EV.Kill)).toBe(true);

    for (let i = 0; i < 62; i++) match.step(DT);
    expect(b.alive).toBe(true);
    expect(b.hp).toBe(b.maxHp);
    expect(collision.canOccupy(b.body.x, b.body.y)).toBe(true);
    expect(match.events.some((e) => e[0] === EV.Respawn)).toBe(true);
  });

  it('ignores damage while invulnerable (dash i-frames)', () => {
    const a = player(1, 'knight', 'A');
    const b = player(2, 'wizard', 'B');
    const match = new Match(map, [a, b], 13, 0);
    a.body.x = 700;
    a.body.y = 400;
    b.body.x = 760;
    b.body.y = 400;
    b.body.iframe = 1;
    const hp = b.hp;
    for (let i = 0; i < 4; i++) {
      match.queueInput(a, { seq: i + 1, mx: 0, my: 0, ax: 1, ay: 0, btn: BTN.FIRE | BTN.AIM_ACTIVE, dt: 1 });
      match.step(DT);
    }
    expect(b.hp).toBe(hp);
    b.body.iframe = 0;
    for (let i = 0; i < 20; i++) {
      match.queueInput(a, { seq: 100 + i, mx: 0, my: 0, ax: 1, ay: 0, btn: BTN.FIRE | BTN.AIM_ACTIVE, dt: 1 });
      match.step(DT);
    }
    expect(b.hp).toBeLessThan(hp);
    void PLAYER_MAX_HP;
  });

  it('reloads a partial magazine after the 1.1 s reload', () => {
    const a = player(1, 'knight', 'A');
    const b = player(2, 'wizard', 'B');
    const match = new Match(map, [a, b], 19, 0);
    a.ammo = 5;
    match.queueInput(a, { seq: 1, mx: 0, my: 0, ax: 1, ay: 0, btn: BTN.RELOAD, dt: 1 });
    match.step(DT);
    expect(a.reloadTimer).toBeGreaterThan(1);
    expect(a.ammo).toBe(5);
    for (let i = 0; i < 34; i++) match.step(DT);
    expect(a.reloadTimer).toBe(0);
    expect(a.ammo).toBe(12);
  });

  it('starts a reload after the last shot and blocks firing until it ends', () => {
    const a = player(1, 'knight', 'A');
    const b = player(2, 'wizard', 'B');
    const match = new Match(map, [a, b], 23, 0);
    a.ammo = 0;
    match.step(DT);
    expect(a.reloadTimer).toBeGreaterThan(0);
    expect(a.ammo).toBe(0);
    match.queueInput(a, { seq: 1, mx: 0, my: 0, ax: 1, ay: 0, btn: BTN.FIRE | BTN.AIM_ACTIVE, dt: 1 });
    match.step(DT);
    expect(a.ammo).toBe(0);
    for (let i = 0; i < 34; i++) match.step(DT);
    expect(a.reloadTimer).toBe(0);
    expect(a.ammo).toBe(12);
  });

  it('caps player health at the class maximum', () => {
    const a = player(1, 'engineer', 'A');
    const b = player(2, 'rogue', 'B');
    const match = new Match(map, [a, b], 17, 0);
    expect(a.maxHp).toBe(CLASSES.engineer.maxHp);
    expect(match.youFor(a).maxHp).toBe(CLASSES.engineer.maxHp);
  });
});
