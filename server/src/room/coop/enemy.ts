import {
  ENEMY_DEFS,
  EV,
  PLAYER_RADIUS,
  type EnemyType,
} from '@shared';
import type { PlayerEnt } from '../state';
import { config } from '../../config';
import type { CoopWorld, Enemy } from './types';

function angleTo(ax: number, ay: number, bx: number, by: number): number {
  return Math.atan2(by - ay, bx - ax);
}

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

/** Move with wall sliding; returns true when the enemy bumped a wall. */
function move(w: CoopWorld, e: Enemy, vx: number, vy: number, dt: number): boolean {
  let blocked = false;
  const nx = e.x + vx * dt;
  if (w.collision.canOccupyRadius(nx, e.y, e.radius)) e.x = nx;
  else blocked = true;
  const ny = e.y + vy * dt;
  if (w.collision.canOccupyRadius(e.x, ny, e.radius)) e.y = ny;
  else blocked = true;
  e.vx = vx;
  e.vy = vy;
  return blocked;
}

function chase(w: CoopWorld, e: Enemy, speed: number, dt: number): PlayerEnt | null {
  const p = w.nearestPlayer(e.x, e.y);
  if (!p) return null;
  const a = angleTo(e.x, e.y, p.body.x, p.body.y);
  e.aim = a;
  move(w, e, Math.cos(a) * speed, Math.sin(a) * speed, dt);
  return p;
}

function contact(w: CoopWorld, e: Enemy, dt: number): void {
  e.hitCd = Math.max(0, e.hitCd - dt);
  if (e.hitCd > 0) return;
  for (const p of w.players) {
    if (!p.alive) continue;
    if (dist(e.x, e.y, p.body.x, p.body.y) > e.radius + PLAYER_RADIUS + 2) continue;
    w.damagePlayer(p, Math.max(1, Math.round(ENEMY_DEFS[e.type].damage * (config.fast ? 0.5 : 1))), e.x, e.y, e.id);
    e.hitCd = 0.85;
    return;
  }
}

export function explodeBomber(w: CoopWorld, e: Enemy): void {
  w.events.push([EV.Explosion, e.x, e.y, 70, e.id, 1]);
  for (const p of w.players) {
    if (!p.alive) continue;
    const d = dist(e.x, e.y, p.body.x, p.body.y);
    if (d > 70 + PLAYER_RADIUS) continue;
    const falloff = 1 - Math.min(1, d / 90);
    w.damagePlayer(p, Math.round(30 * (0.5 + falloff * 0.5)), e.x, e.y, e.id);
  }
}

export function killEnemy(w: CoopWorld, e: Enemy, sourceId: number): void {
  if (e.dead) return;
  e.dead = true;
  const killer = w.players.find((p) => p.id === sourceId);
  if (killer) killer.kills++;
  w.events.push([EV.Kill, e.x, e.y, sourceId, e.id, 1]);
  if (e.type === 'bomber' && e.state !== 1) explodeBomber(w, e);
  if (e.type === 'slime' && !e.minion) {
    for (const off of [-14, 14]) {
      const mini = w.addEnemy('slime', e.x + off, e.y, { minion: true });
      mini.hp = 10;
      mini.maxHp = 10;
    }
  }
  w.dropLoot(e);
}

export function damageEnemy(
  w: CoopWorld,
  e: Enemy,
  amount: number,
  sx: number,
  sy: number,
  sourceId: number,
): void {
  if (e.dead || w.time < e.spawnAt) return;
  let dmg = amount;
  if (e.type === 'shielder') {
    let diff = Math.abs(angleTo(e.x, e.y, sx, sy) - e.facing);
    while (diff > Math.PI) diff = Math.abs(diff - Math.PI * 2);
    if (diff < 1.2) {
      dmg = Math.max(1, amount * 0.2);
      e.state = 1;
      e.phase = 0.2;
    }
  }
  e.hp -= dmg;
  const src = w.players.find((p) => p.id === sourceId);
  if (src) src.damageDealt += dmg;
  w.events.push([EV.Hit, sx, sy, Math.round(dmg), e.id, sourceId]);
  if (e.hp <= 0) killEnemy(w, e, sourceId);
}

export function damageEnemyBurn(w: CoopWorld, e: Enemy, amount: number, sourceId: number): void {
  if (e.dead) return;
  e.hp -= amount;
  const src = w.players.find((p) => p.id === sourceId);
  if (src) src.damageDealt += amount;
  if (e.hp <= 0) killEnemy(w, e, sourceId);
}

function nearestEnemyTarget(w: CoopWorld, e: Enemy): PlayerEnt | null {
  return w.nearestPlayer(e.x, e.y);
}

/** One AI tick for every living enemy. */
export function stepEnemies(w: CoopWorld, dt: number): void {
  for (const e of w.enemies) {
    if (e.dead) continue;
    if (w.time < e.spawnAt) {
      e.state = 9;
      continue;
    }
    if (e.state === 9) e.state = 0;

    if (e.burnUntil > w.time) {
      e.burnTick -= dt;
      if (e.burnTick <= 0) {
        e.burnTick = 0.5;
        damageEnemyBurn(w, e, 3, 0);
        if (e.dead) continue;
      }
    }
    const slow = e.slowUntil > w.time ? 0.5 : 1;
    e.cd = Math.max(0, e.cd - dt);
    const p = nearestEnemyTarget(w, e);

    switch (e.type) {
      case 'slime': {
        if (e.state === 0) {
          if (e.cd <= 0 && p) {
            e.state = 1;
            e.phase = 0.22;
            e.aim = angleTo(e.x, e.y, p.body.x, p.body.y);
          } else if (p) {
            chase(w, e, 26 * slow, dt);
          }
        } else if (e.state === 1) {
          e.phase -= dt;
          if (e.phase <= 0) {
            e.state = 2;
            e.phase = 0.3;
          }
        } else {
          move(w, e, Math.cos(e.aim) * 170 * slow, Math.sin(e.aim) * 170 * slow, dt);
          e.phase -= dt;
          if (e.phase <= 0) {
            e.state = 0;
            e.cd = 0.65;
          }
        }
        break;
      }
      case 'turret': {
        if (p) e.aim = angleTo(e.x, e.y, p.body.x, p.body.y);
        if (e.cd <= 0.4) e.state = 1;
        if (e.cd <= 0) {
          for (let i = 0; i < 3; i++) {
            w.enemyShoot(e, e.aim + (i - 1) * 0.1, 340, 9, 4);
          }
          e.cd = 2;
          e.state = 2;
          e.phase = 0.18;
        }
        if (e.state === 2) {
          e.phase -= dt;
          if (e.phase <= 0) e.state = 0;
        }
        break;
      }
      case 'charger': {
        if (e.state === 0) {
          if (p) {
            e.aim = angleTo(e.x, e.y, p.body.x, p.body.y);
            move(w, e, Math.cos(e.aim) * 55 * slow, Math.sin(e.aim) * 55 * slow, dt);
            if (e.cd <= 0 && dist(e.x, e.y, p.body.x, p.body.y) < 300) {
              e.state = 1;
              e.phase = 0.6;
            }
          }
        } else if (e.state === 1) {
          e.phase -= dt;
          if (e.phase <= 0) {
            e.state = 2;
            e.phase = 0.55;
          }
        } else if (e.state === 2) {
          const blocked = move(w, e, Math.cos(e.aim) * 520 * slow, Math.sin(e.aim) * 520 * slow, dt);
          e.phase -= dt;
          if (blocked || e.phase <= 0) {
            e.state = 3;
            e.stunUntil = w.time + 1;
            if (blocked) w.events.push([EV.Hit, e.x, e.y, 0, e.id, 0]);
          }
        } else {
          if (w.time >= e.stunUntil) {
            e.state = 0;
            e.cd = 1.2;
          }
        }
        break;
      }
      case 'archer': {
        if (p) {
          const d = dist(e.x, e.y, p.body.x, p.body.y);
          e.aim = angleTo(e.x, e.y, p.body.x, p.body.y);
          const a = e.aim + Math.PI / 2;
          if (d < 200) move(w, e, -Math.cos(e.aim) * 90 * slow, -Math.sin(e.aim) * 90 * slow, dt);
          else if (d > 340) move(w, e, Math.cos(e.aim) * 90 * slow, Math.sin(e.aim) * 90 * slow, dt);
          else move(w, e, Math.cos(a) * 55 * slow, Math.sin(a) * 55 * slow, dt);
          if (e.cd <= 0.35) e.state = 1;
          if (e.cd <= 0) {
            w.enemyShoot(e, e.aim, 430, 12, 4);
            e.cd = 1.8;
            e.state = 2;
            e.phase = 0.18;
          }
        }
        if (e.state === 2) {
          e.phase -= dt;
          if (e.phase <= 0) e.state = 0;
        }
        break;
      }
      case 'bomber': {
        if (e.state === 0) {
          const target = chase(w, e, 110 * slow, dt);
          if (target && dist(e.x, e.y, target.body.x, target.body.y) < 40) {
            e.state = 1;
            e.phase = 0.7;
          }
        } else {
          e.phase -= dt;
          if (e.phase <= 0) {
            explodeBomber(w, e);
            e.hp = 0;
            killEnemy(w, e, 0);
          }
        }
        break;
      }
      case 'shielder': {
        if (p) {
          e.aim = angleTo(e.x, e.y, p.body.x, p.body.y);
          e.facing = e.aim;
          move(w, e, Math.cos(e.aim) * 80 * slow, Math.sin(e.aim) * 80 * slow, dt);
        }
        if (e.state === 1) {
          e.phase -= dt;
          if (e.phase <= 0) e.state = 0;
        }
        break;
      }
      case 'summoner': {
        if (e.state === 1) {
          e.phase -= dt;
          if (e.phase <= 0) {
            for (const off of [-22, 22]) {
              const add = w.addEnemy('slime', e.x + off, e.y + 16, {});
              add.spawnAt = w.time + 0.2;
            }
            e.state = 0;
          }
        } else if (e.state === 2) {
          e.phase -= dt;
          if (e.phase <= 0) e.state = 0;
        } else if (p) {
          const d = dist(e.x, e.y, p.body.x, p.body.y);
          e.aim = angleTo(e.x, e.y, p.body.x, p.body.y);
          if (d < 120 && e.cd <= 0) {
            const spots = w.floor.rooms.find((r) => r.id === w.roomAt(e.x, e.y))?.spawns ?? [];
            const spot = spots[w.rng.int(0, Math.max(0, spots.length - 1))];
            if (spot) {
              e.x = spot.x;
              e.y = spot.y;
            }
            e.state = 2;
            e.phase = 0.35;
            e.cd = 2;
          } else if (e.cd <= 0) {
            e.state = 1;
            e.phase = 1.5;
            e.cd = 4;
            w.events.push([EV.Laser, e.x, e.y, e.aim, e.id, 0]);
          } else if (d > 200) {
            move(w, e, Math.cos(e.aim) * 60 * slow, Math.sin(e.aim) * 60 * slow, dt);
          }
        }
        break;
      }
      default:
        break;
    }

    if (e.type !== 'bomber' || e.state !== 1) contact(w, e, dt);
  }
  for (let i = w.enemies.length - 1; i >= 0; i--) {
    if (w.enemies[i]?.dead) w.enemies.splice(i, 1);
  }
}

/** Spawn helper used by waves and boss adds. */
export function makeEnemy(
  w: CoopWorld,
  id: number,
  type: EnemyType,
  x: number,
  y: number,
  opts?: { minion?: boolean; hpMul?: number },
): Enemy {
  const def = ENEMY_DEFS[type];
  const mul = opts?.hpMul ?? 1;
  const hp = Math.max(1, Math.round(def.hp * mul * (config.fast ? 0.25 : 1)));
  return {
    id,
    type,
    x,
    y,
    vx: 0,
    vy: 0,
    hp,
    maxHp: hp,
    radius: def.radius,
    aim: 0,
    state: 9,
    cd: w.rng.range(0.4, 1.2),
    hitCd: 0,
    phase: 0,
    spawnAt: w.time + 0.6,
    slowUntil: 0,
    burnUntil: 0,
    burnTick: 0,
    stunUntil: 0,
    facing: 0,
    minion: opts?.minion ?? false,
    dead: false,
  };
}
