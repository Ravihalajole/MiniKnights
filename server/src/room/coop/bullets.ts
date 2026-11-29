import {
  BOSS,
  EV,
  PLAYER_RADIUS,
  TILE_SIZE,
  WEAPONS,
  raycastGrid,
} from '@shared';
import { segmentCircle, segmentRect } from '../match';
import { breakPillar, damageBoss } from './boss';
import { damageEnemy } from './enemy';
import type { CoopWorld } from './types';

export function spawnBullet(
  w: CoopWorld,
  owner: number,
  hostile: boolean,
  x: number,
  y: number,
  angle: number,
  speed: number,
  damage: number,
  radius: number,
  pierce: number,
  weaponId: string,
): void {
  const id = w.nextId();
  w.bullets.push({
    id,
    owner,
    hostile,
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    life: 2.2,
    damage,
    radius,
    pierce,
    hit: new Set(),
    weaponId,
  });
}

function applyWeapon(w: CoopWorld, bulletOwner: number, target: { slowUntil: number; burnUntil: number }, weaponId: string): void {
  if (weaponId === 'frost_wand') target.slowUntil = Math.max(target.slowUntil, w.time + 1.5);
  if (weaponId === 'dragon_breath') target.burnUntil = Math.max(target.burnUntil, w.time + 2);
  if (weaponId === 'arcane_staff') {
    const src = w.players.find((p) => p.id === bulletOwner);
    if (src) src.shotsHit++;
  }
}

/** Moves every bullet, resolving the closest hit against walls, props, enemies and players. */
export function stepBullets(w: CoopWorld, dt: number): void {
  for (let i = w.bullets.length - 1; i >= 0; i--) {
    const b = w.bullets[i]!;
    const x0 = b.x;
    const y0 = b.y;
    const x1 = x0 + b.vx * dt;
    const y1 = y0 + b.vy * dt;
    b.life -= dt;

    let bestT = 1;
    let enemyHit: (typeof w.enemies)[number] | null = null;
    let playerHit: (typeof w.players)[number] | null = null;
    let pillarHit: number | null = null;
    let bossHit = false;

    const wall = raycastGrid(x0, y0, x1, y1, TILE_SIZE, w.collision.isSolidTile);
    if (wall.hit) bestT = wall.t;
    for (const r of w.collision.solidRects) {
      const t = segmentRect(x0, y0, x1, y1, r.x, r.y, r.w, r.h);
      if (t !== null && t < bestT) bestT = t;
    }

    if (b.hostile) {
      for (const p of w.players) {
        if (!p.alive) continue;
        const t = segmentCircle(x0, y0, x1, y1, p.body.x, p.body.y, PLAYER_RADIUS + 2);
        if (t !== null && t < bestT) {
          bestT = t;
          playerHit = p;
        }
      }
    } else {
      for (const e of w.enemies) {
        if (e.dead || b.hit.has(e.id)) continue;
        const t = segmentCircle(x0, y0, x1, y1, e.x, e.y, e.radius + 2);
        if (t !== null && t < bestT) {
          bestT = t;
          enemyHit = e;
        }
      }
      const boss = w.boss;
      if (boss && boss.hp > 0 && !b.hit.has(boss.id)) {
        const t = segmentCircle(x0, y0, x1, y1, boss.x, boss.y, BOSS.radius);
        if (t !== null && t < bestT) {
          bestT = t;
          bossHit = true;
        }
      }
      for (const [id, state] of w.bossPillars) {
        if (state.hp <= 0) continue;
        const prop = w.floor.props.find((p) => p.id === id);
        if (!prop) continue;
        const t = segmentRect(x0, y0, x1, y1, prop.x, prop.y, prop.w, prop.h);
        if (t !== null && t < bestT) {
          bestT = t;
          pillarHit = id;
        }
      }
    }

    if (enemyHit) {
      const src = w.players.find((p) => p.id === b.owner);
      if (src) src.shotsHit++;
      applyWeapon(w, b.owner, enemyHit, b.weaponId);
      damageEnemy(w, enemyHit, b.damage, x0 + (x1 - x0) * bestT, y0 + (y1 - y0) * bestT, b.owner);
      if (b.pierce > 0) {
        b.pierce--;
        b.hit.add(enemyHit.id);
        b.x = x0 + (x1 - x0) * Math.min(1, bestT + 0.02);
        b.y = y0 + (y1 - y0) * Math.min(1, bestT + 0.02);
        continue;
      }
      w.bullets.splice(i, 1);
      continue;
    }
    if (playerHit) {
      w.damagePlayer(playerHit, b.damage, x0 + (x1 - x0) * bestT, y0 + (y1 - y0) * bestT, b.owner);
      w.bullets.splice(i, 1);
      continue;
    }
    if (bossHit && w.boss) {
      const src = w.players.find((p) => p.id === b.owner);
      if (src) src.shotsHit++;
      damageBoss(w, w.boss, b.damage, b.owner);
      w.bullets.splice(i, 1);
      continue;
    }
    if (pillarHit !== null) {
      const state = w.bossPillars.get(pillarHit);
      if (state) {
        state.hp = Math.max(0, state.hp - b.damage);
        const prop = w.floor.props.find((p) => p.id === pillarHit);
        if (prop) {
          w.events.push([EV.Hit, prop.x + prop.w / 2, prop.y + prop.h / 2, Math.round(b.damage), pillarHit, b.owner]);
          if (state.hp <= 0) {
            w.events.push([EV.CrateBreak, prop.x + prop.w / 2, prop.y + prop.h / 2, 0, pillarHit, 1]);
            breakPillar(w, pillarHit);
          }
        }
      }
      w.bullets.splice(i, 1);
      continue;
    }
    if (bestT < 1 || b.life <= 0) {
      if (bestT < 1) w.events.push([EV.Hit, x0 + (x1 - x0) * bestT, y0 + (y1 - y0) * bestT, 0, 0, 0]);
      w.bullets.splice(i, 1);
      continue;
    }
    b.x = x1;
    b.y = y1;
  }
}

export function weaponFor(id: string) {
  return WEAPONS[id] ?? WEAPONS['pistol']!;
}
