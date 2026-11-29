import {
  BOSS,
  EV,
  PLAYER_RADIUS,
  TILE_SIZE,
  bossHp,
  type EnemyType,
} from '@shared';
import { config } from '../../config';
import type { CoopWorld, Boss } from './types';

function angleTo(ax: number, ay: number, bx: number, by: number): number {
  return Math.atan2(by - ay, bx - ax);
}

function bossRoom(w: CoopWorld) {
  return w.floor.rooms.find((r) => r.id === w.bossRoom) ?? w.floor.rooms[0]!;
}

function pickSpawn(w: CoopWorld): { x: number; y: number } {
  const room = bossRoom(w);
  const spots = room.spawns.filter((s) => Math.hypot(s.x - w.boss!.x, s.y - w.boss!.y) > 120);
  return spots[w.rng.int(0, Math.max(0, spots.length - 1))] ?? { x: room.x * 32 + 64, y: room.y * 32 + 64 };
}

/** Boss hits are softened in the test-only fast mode. */
function bossDmg(base: number): number {
  return Math.max(1, Math.round(base * (config.fast ? 0.4 : 1)));
}

export function spawnBoss(w: CoopWorld): Boss {
  const room = bossRoom(w);
  const cx = (room.x + room.w / 2) * TILE_SIZE;
  const cy = (room.y + room.h / 2) * TILE_SIZE;
  const maxHp = Math.max(1, Math.round(bossHp(w.players.length) * (config.fast ? 0.25 : 1)));
  const boss: Boss = {
    id: BOSS.id,
    x: cx,
    y: cy,
    vx: 0,
    vy: 0,
    hp: maxHp,
    maxHp,
    phase: 1,
    state: 7,
    aim: Math.PI / 2,
    cd: 3,
    slamAt: 0,
    slamX: cx,
    slamY: cy,
    slamCount: 0,
    laserAt: w.time + BOSS.laserEvery,
    laserAngle: 0,
    laserT: 0,
    summonAt: w.time + BOSS.summonEvery,
    throwAt: w.time + 6,
    lavaAt: w.time + BOSS.lavaEvery,
    ventAt: 0,
    ventTiles: [],
    coreUntil: 0,
    shieldUntil: 0,
    exposed: [],
    broken: 0,
    introAt: w.time + 1.2,
    deadAt: 0,
    addAt: 0,
    laserHits: new Map(),
    lavaHits: new Map(),
  };
  w.boss = boss;
  w.events.push([EV.Spawn, cx, cy, 0, BOSS.id, 0]);
  return boss;
}

function slam(w: CoopWorld, boss: Boss): void {
  w.events.push([EV.Slam, boss.slamX, boss.slamY, BOSS.slamRadius, BOSS.slamDamage, 0]);
  for (const p of w.players) {
    if (!p.alive) continue;
    if (Math.hypot(p.body.x - boss.slamX, p.body.y - boss.slamY) > BOSS.slamRadius + PLAYER_RADIUS) continue;
    w.damagePlayer(p, bossDmg(BOSS.slamDamage), boss.slamX, boss.slamY, BOSS.id);
  }
}

function throwPillar(w: CoopWorld, boss: Boss, angle: number): void {
  // Keep at least two pillars standing: the 10% shield needs them.
  const intact = [...w.bossPillars.entries()].filter(([, s]) => s.hp > 0);
  if (intact.length > 2) {
    const pick = intact[w.rng.int(0, intact.length - 1)]!;
    pick[1].hp = 0;
    const prop = w.floor.props.find((p) => p.id === pick[0]);
    if (prop) w.events.push([EV.CrateBreak, prop.x + prop.w / 2, prop.y + prop.h / 2, 0, prop.id, 1]);
  }
  w.bossShoot(boss.x, boss.y - 20, angle, 300, BOSS.throwDamage, 7);
}

function startShield(w: CoopWorld, boss: Boss): void {
  const intact = [...w.bossPillars.entries()].filter(([, s]) => s.hp > 0);
  boss.exposed = intact.slice(0, 2).map(([id]) => id);
  for (const id of boss.exposed) {
    const state = w.bossPillars.get(id);
    if (state) {
      state.hp = 60;
      state.maxHp = 60;
    }
  }
  boss.broken = 0;
  boss.shieldUntil = w.time + BOSS.shieldTime;
  w.events.push([EV.BossPhase, boss.x, boss.y, boss.phase, 1, 0]);
}

/** Player bullets hit the core; exposed pillars break the 10% shield early. */
export function damageBoss(w: CoopWorld, boss: Boss, amount: number, sourceId: number): number {
  if (boss.hp <= 0) return 0;
  if (boss.shieldUntil > w.time) {
    if (boss.broken < 2) {
      w.events.push([EV.Hit, boss.x, boss.y - 20, 0, boss.id, sourceId]);
      return 0;
    }
    boss.shieldUntil = 0;
    w.events.push([EV.ShieldBreak, boss.x, boss.y, 0, boss.id, 0]);
  }
  const mul = boss.coreUntil > w.time ? 1.5 : 1;
  const dmg = amount * mul;
  boss.hp = Math.max(0, boss.hp - dmg);
  const src = w.players.find((p) => p.id === sourceId);
  if (src) src.damageDealt += dmg;
  w.events.push([EV.Hit, boss.x, boss.y - 24, Math.round(dmg), boss.id, sourceId]);
  if (boss.hp <= 0) {
    boss.deadAt = w.time;
    boss.state = 9;
    w.events.push([EV.BossDeath, boss.x, boss.y, 0, boss.id, 0]);
  }
  return dmg;
}

export function breakPillar(w: CoopWorld, pillarId: number): void {
  const boss = w.boss;
  if (!boss) return;
  if (!boss.exposed.includes(pillarId)) return;
  if (w.bossPillars.get(pillarId)?.hp !== 0) return;
  boss.broken++;
  if (boss.broken >= 2 && boss.shieldUntil > w.time) {
    boss.shieldUntil = 0;
    w.events.push([EV.ShieldBreak, boss.x, boss.y, 0, boss.id, 0]);
  }
}

/** One boss tick: phases, movement, slams, laser, adds, vents, throws. */
export function stepBoss(w: CoopWorld, dt: number): void {
  const boss = w.boss;
  if (!boss || boss.hp <= 0) return;
  if (w.time < boss.introAt) return;
  if (boss.state === 7) boss.state = 0;

  const ratio = boss.hp / boss.maxHp;
  const want = ratio <= BOSS.phases[1]! ? 3 : ratio <= BOSS.phases[0]! ? 2 : 1;
  if (want !== boss.phase) {
    boss.phase = want;
    boss.state = 0;
    boss.cd = 1.5;
    boss.laserAt = Math.max(boss.laserAt, w.time + 4);
    w.events.push([EV.BossPhase, boss.x, boss.y, boss.phase, 0, 0]);
  }
  const intactPillars = [...w.bossPillars.values()].filter((s) => s.hp > 0).length;
  if (
    ratio <= BOSS.shieldAt &&
    boss.shieldUntil === 0 &&
    boss.broken < 2 &&
    boss.exposed.length === 0 &&
    intactPillars >= 2
  ) {
    startShield(w, boss);
  }

  const speed = BOSS.speed * (boss.phase === 3 ? 1.3 : 1);
  const target = w.nearestPlayer(boss.x, boss.y);
  if (target) boss.aim = angleTo(boss.x, boss.y, target.body.x, target.body.y);

  boss.cd = Math.max(0, boss.cd - dt);

  if (boss.state === 0) {
    if (boss.phase >= 2 && w.time >= boss.laserAt) {
      boss.state = 2;
      boss.slamAt = w.time;
      boss.laserT = 1.4;
      boss.laserAngle = boss.aim;
      return;
    }
    if (boss.phase >= 2 && w.time >= boss.summonAt) {
      boss.state = 4;
      boss.slamAt = w.time;
      boss.summonAt = w.time + BOSS.summonEvery;
      return;
    }
    if (boss.phase === 3 && w.time >= boss.lavaAt) {
      boss.state = 5;
      boss.slamAt = w.time;
      boss.lavaAt = w.time + BOSS.lavaEvery;
      openVents(w, boss);
      return;
    }
    if (boss.phase >= 1 && w.time >= boss.throwAt && boss.phase < 3) {
      boss.throwAt = w.time + 6;
      throwPillar(w, boss, boss.aim);
    }
    if (boss.cd <= 0 && target) {
      boss.slamX = target.body.x;
      boss.slamY = target.body.y;
      boss.state = 1;
      boss.slamAt = w.time;
      boss.slamCount = boss.phase === 3 ? 3 : 0;
      return;
    }
    if (target) {
      const d = Math.hypot(target.body.x - boss.x, target.body.y - boss.y);
      if (d > 70) {
        const nx = boss.x + Math.cos(boss.aim) * speed * dt;
        const ny = boss.y + Math.sin(boss.aim) * speed * dt;
        if (w.collision.canOccupyRadius(nx, boss.y, BOSS.radius)) boss.x = nx;
        if (w.collision.canOccupyRadius(boss.x, ny, BOSS.radius)) boss.y = ny;
      }
    }
    return;
  }

  if (boss.state === 1) {
    if (w.time - boss.slamAt >= 0.9) {
      slam(w, boss);
      if (boss.slamCount > 0) {
        boss.slamCount--;
        boss.slamAt = w.time;
        const t = w.nearestPlayer(boss.x, boss.y);
        if (t) {
          boss.slamX = t.body.x;
          boss.slamY = t.body.y;
        }
        boss.state = 1;
      } else {
        boss.state = 0;
        boss.cd = boss.phase === 3 ? 2.2 : 3.4;
      }
    }
    return;
  }

  if (boss.state === 2) {
    boss.laserT -= dt;
    if (boss.laserT <= 0) {
      boss.state = 3;
      boss.laserT = 3;
      boss.laserAngle = boss.aim;
      boss.laserHits.clear();
      boss.laserAt = w.time + BOSS.laserEvery;
    }
    return;
  }

  if (boss.state === 3) {
    boss.laserAngle += ((Math.PI * 2) / 3) * dt;
    boss.aim = boss.laserAngle;
    boss.laserT -= dt;
    for (const p of w.players) {
      if (!p.alive) continue;
      const a = angleTo(boss.x, boss.y, p.body.x, p.body.y);
      let diff = Math.abs(a - boss.laserAngle);
      while (diff > Math.PI) diff = Math.abs(diff - Math.PI * 2);
      const along = Math.cos(diff) * Math.hypot(p.body.x - boss.x, p.body.y - boss.y);
      if (diff > 0.12 || along < 0) continue;
      const last = boss.laserHits.get(p.id) ?? 0;
      if (w.time - last < 0.5) continue;
      boss.laserHits.set(p.id, w.time);
      w.damagePlayer(p, bossDmg(BOSS.laserDamage), p.body.x, p.body.y, BOSS.id);
    }
    if (boss.laserT <= 0) {
      boss.state = 0;
      boss.coreUntil = w.time + 4;
      boss.cd = 2;
    }
    return;
  }

  if (boss.state === 4) {
    if (w.time - boss.slamAt >= 0.8) {
      const adds: EnemyType[] = ['charger', 'charger', 'archer'];
      for (const type of adds) {
        const s = pickSpawn(w);
        w.addBossAdd(type, s.x, s.y);
      }
      boss.state = 0;
      boss.cd = 2;
    }
    return;
  }

  if (boss.state === 5) {
    if (w.time - boss.slamAt >= 0.8 && boss.ventTiles.length > 0 && boss.ventAt === 0) {
      boss.ventAt = w.time + 1.2;
      for (const idx of boss.ventTiles) {
        w.events.push([EV.Lava, (idx % w.floor.width) * TILE_SIZE + 16, Math.floor(idx / w.floor.width) * TILE_SIZE + 16, 0, 0, 0]);
      }
    }
    if (boss.ventTiles.length > 0) {
      for (const p of w.players) {
        if (!p.alive) continue;
        const tx = Math.floor(p.body.x / TILE_SIZE);
        const ty = Math.floor(p.body.y / TILE_SIZE);
        if (!boss.ventTiles.includes(ty * w.floor.width + tx)) continue;
        const last = boss.lavaHits.get(p.id) ?? 0;
        if (w.time - last < 0.5) continue;
        boss.lavaHits.set(p.id, w.time);
        w.damagePlayer(p, bossDmg(12), p.body.x, p.body.y, BOSS.id);
      }
    }
    if (boss.ventAt > 0 && w.time >= boss.ventAt) {
      boss.ventTiles = [];
      boss.ventAt = 0;
      boss.state = 0;
      boss.cd = 2.5;
    }
    return;
  }
}

function openVents(w: CoopWorld, boss: Boss): void {
  const room = bossRoom(w);
  boss.ventTiles = [];
  for (let ty = room.y + 2; ty < room.y + room.h - 2; ty++) {
    for (let tx = room.x + 2; tx < room.x + room.w - 2; tx++) {
      if ((tx + ty) % 2 !== 0) continue;
      boss.ventTiles.push(ty * w.floor.width + tx);
    }
  }
  w.events.push([EV.Lava, boss.x, boss.y, 0, 1, 0]);
}
