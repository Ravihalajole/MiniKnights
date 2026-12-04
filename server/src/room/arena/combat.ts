import {
  BARREL_DAMAGE,
  BARREL_RADIUS,
  BUSH_REVEAL_TIME,
  EV,
  MAX_PROJECTILES,
  PLAYER_RADIUS,
  TILE_SIZE,
  WEAPONS,
  damageDuck,
  duckAlive,
  faunaPoseAt,
  raycastGrid,
  type WeaponDef,
} from '@shared';
import { segmentCircle, segmentRect } from '../match';
import {
  damageMul,
  fireRateMul,
  hasPerk,
  knockbackDealt,
  perkCount,
} from './perks';
import type { ArenaHost, Bullet, Fighter, PropState } from './types';

let nextBulletId = 5000;

export function weaponOf(f: Fighter): WeaponDef {
  return WEAPONS[f.weaponId] ?? WEAPONS['pistol']!;
}

function inShield(f: Fighter): boolean {
  return f.shield > 0 || !f.alive || f.out;
}

export function tryFire(host: ArenaHost, f: Fighter): void {
  if (f.fireCd > 0 || f.reload > 0 || f.ammo <= 0 || !f.alive || f.out) return;
  const w = host.weaponOf(f);
  f.fireCd = 1 / (w.fireRate * fireRateMul(f));
  f.ammo--;
  const rng = host.rng;
  const shots = w.pellets;
  for (let i = 0; i < shots; i++) {
    const spread = ((w.spread * Math.PI) / 180) * (rng.float() - 0.5);
    const angle = f.p.aim + spread;
    const x = f.p.body.x + Math.cos(angle) * 15;
    const y = f.p.body.y + Math.sin(angle) * 15;
    const lucky = hasPerk(f, 'lucky_shells') && rng.chance(0.15);
    if (host.bullets.length >= MAX_PROJECTILES) host.bullets.shift();
    host.bullets.push({
      id: nextBulletId++,
      owner: f.p.id,
      x,
      y,
      vx: Math.cos(angle) * w.projectileSpeed,
      vy: Math.sin(angle) * w.projectileSpeed,
      life: w.range / w.projectileSpeed,
      damage: w.damage * damageMul(f) * (lucky ? 2 : 1),
      knockback: w.knockback * knockbackDealt(f),
      bounces: hasPerk(f, 'bouncing_bullets') ? Math.max(1, w.bounce ?? 0) : w.bounce ?? 0,
      pierce: w.pierce ?? 0,
      ricochet: hasPerk(f, 'ricochet'),
      color: w.color,
      lag: f.p.lagMs,
    });
  }
  // A shot breaks bush concealment for a moment, as the rustle gives it away.
  f.revealUntil = host.time + BUSH_REVEAL_TIME;
  host.emit(EV.Shot, f.p.body.x, f.p.body.y, f.p.aim, f.p.id, 0);
}

function reflect(b: Bullet, nx: number, ny: number): void {
  if (Math.abs(nx) > Math.abs(ny)) b.vx = -b.vx;
  else b.vy = -b.vy;
  b.bounces--;
  b.life = Math.max(b.life, 0.25);
}

function ricochetAtNearest(host: ArenaHost, b: Bullet): boolean {
  let best: Fighter | null = null;
  let bestD = 1e9;
  for (const f of host.aliveFighters()) {
    if (f.p.id === b.owner || host.isHidden(f)) continue;
    const d = Math.hypot(f.p.body.x - b.x, f.p.body.y - b.y);
    if (d < bestD) {
      bestD = d;
      best = f;
    }
  }
  if (!best) return false;
  const a = Math.atan2(best.p.body.y - b.y, best.p.body.x - b.x);
  const speed = Math.hypot(b.vx, b.vy);
  b.vx = Math.cos(a) * speed;
  b.vy = Math.sin(a) * speed;
  b.ricochet = false;
  b.life = Math.max(b.life, 0.3);
  return true;
}

export function stepBullets(host: ArenaHost, dt: number): void {
  for (let i = host.bullets.length - 1; i >= 0; i--) {
    const b = host.bullets[i]!;
    const x0 = b.x;
    const y0 = b.y;
    const x1 = x0 + b.vx * dt;
    const y1 = y0 + b.vy * dt;
    b.life -= dt;

    let bestT = 1;
    let hitFighter: Fighter | null = null;
    let hitProp: PropState | null = null;
    let hitDuck = -1;
    const wall = raycastGrid(x0, y0, x1, y1, TILE_SIZE, host.collision.isSolidTile);
    if (wall.hit) bestT = wall.t;
    for (const r of host.collision.solidRects) {
      const t = segmentRect(x0, y0, x1, y1, r.x, r.y, r.w, r.h);
      if (t !== null && t < bestT) bestT = t;
    }
    for (const prop of host.props) {
      if (prop.dead) continue;
      const t = segmentRect(x0, y0, x1, y1, prop.x, prop.y, prop.w, prop.h);
      if (t !== null && t < bestT) {
        bestT = t;
        hitProp = prop;
      }
    }
    for (const f of host.fighters) {
      if (f.p.id === b.owner || inShield(f)) continue;
      // Resolve against the target's position as the shooter saw it. A
      // projectile keeps the lag it was fired with, so the rewind follows the
      // bullet across its flight instead of freezing the target at fire time.
      const p = host.positionAt(f, b.lag);
      const t = segmentCircle(x0, y0, x1, y1, p.x, p.y, PLAYER_RADIUS + 2);
      if (t !== null && t < bestT) {
        bestT = t;
        hitFighter = f;
        hitProp = null;
      }
    }
    for (const inv of host.invaders) {
      const t = segmentCircle(x0, y0, x1, y1, inv.x, inv.y, 14);
      if (t !== null && t < bestT) {
        bestT = t;
        hitFighter = null;
        hitProp = null;
        hitDuck = -1;
        inv.hp -= b.damage;
        host.emit(EV.Hit, x0 + (x1 - x0) * bestT, y0 + (y1 - y0) * bestT, b.damage, inv.id, b.owner);
      }
    }
    for (let i = 0; i < host.fauna.length; i++) {
      const state = host.duckStates[i];
      if (!state || !duckAlive(state, host.time)) continue;
      const fauna = host.fauna[i]!;
      const pose = faunaPoseAt(fauna, host.time);
      // Slightly generous: the bird is a small, moving target on a phone.
      const t = segmentCircle(x0, y0, x1, y1, pose.x, pose.y, fauna.radius + 5);
      if (t !== null && t < bestT) {
        bestT = t;
        hitFighter = null;
        hitProp = null;
        hitDuck = i;
      }
    }

    if (hitDuck >= 0) {
      const hx = x0 + (x1 - x0) * bestT;
      const hy = y0 + (y1 - y0) * bestT;
      const state = host.duckStates[hitDuck]!;
      host.emit(EV.Hit, hx, hy, b.damage, 7000 + hitDuck, b.owner);
      if (damageDuck(state, b.damage, host.time)) {
        host.emit(EV.DuckDown, hx, hy, 0, 7000 + hitDuck, b.owner);
      }
      if (b.pierce > 0) {
        b.pierce--;
        b.x = hx + (b.vx / 1000) * 6;
        b.y = hy + (b.vy / 1000) * 6;
        continue;
      }
      host.bullets.splice(i, 1);
      continue;
    }

    if (hitFighter) {
      const hx = x0 + (x1 - x0) * bestT;
      const hy = y0 + (y1 - y0) * bestT;
      host.damage(hitFighter, b.damage, b.owner, hx, hy, false);
      applyKnockback(hitFighter, b, hx, hy);
      const owner = host.fighterById(b.owner);
      if (owner && hasPerk(owner, 'vampiric') && owner.vampHeal < 6) {
        const heal = Math.min(1.5 * perkCount(owner, 'vampiric'), 6 - owner.vampHeal);
        owner.vampHeal += heal;
        owner.p.hp = Math.min(owner.maxHp, owner.p.hp + heal);
      }
      if (b.pierce > 0) {
        b.pierce--;
        b.x = hx + (b.vx / 1000) * 6;
        b.y = hy + (b.vy / 1000) * 6;
        continue;
      }
      host.bullets.splice(i, 1);
      continue;
    }
    if (hitProp) {
      const hx = x0 + (x1 - x0) * bestT;
      const hy = y0 + (y1 - y0) * bestT;
      damageProp(host, hitProp, b.damage, hx, hy, b.owner);
      if (b.pierce > 0) {
        b.pierce--;
        continue;
      }
      host.bullets.splice(i, 1);
      continue;
    }
    if (bestT < 1 || b.life <= 0) {
      if (b.bounces > 0 && wall.hit) {
        b.x = x0 + (x1 - x0) * bestT;
        b.y = y0 + (y1 - y0) * bestT;
        reflect(b, wall.nx, wall.ny);
        continue;
      }
      if (b.ricochet && ricochetAtNearest(host, b)) continue;
      const hx = x0 + (x1 - x0) * bestT;
      const hy = y0 + (y1 - y0) * bestT;
      host.emit(EV.Hit, hx, hy, 0, 0, 0);
      host.bullets.splice(i, 1);
      continue;
    }
    b.x = x1;
    b.y = y1;
  }
}

function applyKnockback(f: Fighter, b: Bullet, hx: number, hy: number): void {
  const len = Math.hypot(f.p.body.x - hx, f.p.body.y - hy) || 1;
  f.p.body.vx += ((f.p.body.x - hx) / len) * b.knockback;
  f.p.body.vy += ((f.p.body.y - hy) / len) * b.knockback;
}

export function damageProp(
  host: ArenaHost,
  prop: PropState,
  amount: number,
  sx: number,
  sy: number,
  sourceId: number,
): void {
  if (prop.dead) return;
  prop.hp -= amount;
  host.emit(EV.Hit, sx, sy, amount, prop.id, sourceId);
  if (prop.hp > 0) return;
  prop.dead = true;
  host.propBroken(prop);
  if (prop.kind === 'barrel') {
    host.emit(EV.Explosion, prop.x + prop.w / 2, prop.y + prop.h / 2, BARREL_RADIUS, prop.id, sourceId);
    explode(host, prop.x + prop.w / 2, prop.y + prop.h / 2, BARREL_RADIUS, BARREL_DAMAGE, sourceId);
  } else if (prop.kind === 'crate') {
    host.emit(EV.CrateBreak, prop.x + prop.w / 2, prop.y + prop.h / 2, 0, prop.id, sourceId);
  } else {
    host.emit(EV.Explosion, prop.x + prop.w / 2, prop.y + prop.h / 2, 40, prop.id, sourceId);
  }
}

export function explode(
  host: ArenaHost,
  x: number,
  y: number,
  radius: number,
  damage: number,
  sourceId: number,
): void {
  for (const f of host.fighters) {
    if (!f.alive || f.out) continue;
    const d = Math.hypot(f.p.body.x - x, f.p.body.y - y);
    if (d > radius + PLAYER_RADIUS) continue;
    const falloff = 1 - (d / radius) * 0.5;
    host.damage(f, damage * falloff, sourceId, f.p.body.x, f.p.body.y, true);
  }
  for (const inv of host.invaders) {
    if (Math.hypot(inv.x - x, inv.y - y) <= radius + 14) inv.hp -= damage;
  }
  for (const prop of host.props) {
    if (prop.dead || prop.kind === 'torch') continue;
    const cx = prop.x + prop.w / 2;
    const cy = prop.y + prop.h / 2;
    if (Math.hypot(cx - x, cy - y) > radius + Math.max(prop.w, prop.h) * 0.5) continue;
    if (prop.kind === 'barrel') {
      const again = host.props.find((p) => p.id === prop.id);
      if (again && !again.dead) damageProp(host, again, 999, cx, cy, sourceId);
    } else {
      damageProp(host, prop, damage * (1 - (Math.hypot(cx - x, cy - y) / radius) * 0.5), x, y, sourceId);
    }
  }
}

export function stepFirePatches(host: ArenaHost, dt: number): void {
  for (let i = host.firePatches.length - 1; i >= 0; i--) {
    const p = host.firePatches[i]!;
    if (host.time >= p.until) {
      host.firePatches.splice(i, 1);
      continue;
    }
    for (const f of host.fighters) {
      if (!f.alive || f.out || f.p.id === p.owner) continue;
      if (Math.hypot(f.p.body.x - p.x, f.p.body.y - p.y) > 24) continue;
      host.damage(f, 12 * dt, p.owner, p.x, p.y, true);
    }
    void dt;
  }
}

export function resetBulletIds(seed: number): void {
  nextBulletId = 5000 + (seed % 1000) * 1000;
}
