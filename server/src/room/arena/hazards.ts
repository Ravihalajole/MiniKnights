import {
  EV,
  PAD_LAUNCH_SPEED,
  SPIKE_DAMAGE,
  SPIKE_DOWN_TIME,
  SPIKE_UP_TIME,
  TELEPORT_CHANNEL,
  TILE_SIZE,
  Tile,
  moveCircle,
  type MapDef,
} from '@shared';
import type { ArenaHost, Fighter } from './types';

export interface Crumble {
  x: number;
  y: number;
  at: number;
}

/** Tiles one step in from the wall; ring 0 is the outer playable ring. */
export function ringTiles(map: MapDef, ring: number): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  const left = 1 + ring;
  const right = map.width - 2 - ring;
  const top = 1 + ring;
  const bottom = map.height - 2 - ring;
  if (left > right || top > bottom) return out;
  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; x++) {
      if (x !== left && x !== right && y !== top && y !== bottom) continue;
      const t = map.tiles[y * map.width + x] ?? Tile.Wall;
      if (t === Tile.Wall || t === Tile.Lava || t === Tile.Chasm) continue;
      out.push({ x, y });
    }
  }
  return out;
}

export function queueCrumble(host: ArenaHost, map: MapDef, ring: number, queue: Crumble[]): void {
  for (const t of ringTiles(map, ring)) {
    queue.push({ x: t.x, y: t.y, at: host.time + 1 });
    host.emit(EV.Crumble, t.x, t.y, 0, 0, 0);
  }
}

export function stepCrumble(host: ArenaHost, map: MapDef, queue: Crumble[]): void {
  for (let i = queue.length - 1; i >= 0; i--) {
    const c = queue[i]!;
    if (host.time < c.at) continue;
    const idx = c.y * map.width + c.x;
    map.tiles[idx] = Tile.Lava;
    host.emit(EV.Crumble, c.x, c.y, 1, 0, 0);
    queue.splice(i, 1);
  }
}

export function stepFighterHazards(host: ArenaHost, f: Fighter, dt: number): void {
  if (!f.alive || f.out) return;
  const map = host.map;
  const tx = Math.floor(f.p.body.x / TILE_SIZE);
  const ty = Math.floor(f.p.body.y / TILE_SIZE);
  const tile = map.tiles[ty * map.width + tx] ?? Tile.Wall;

  f.slowMul = 1;
  f.spikeCd = Math.max(0, f.spikeCd - dt);
  f.padCd = Math.max(0, f.padCd - dt);
  f.lavaTick -= dt;

  if (tile === Tile.Lava) {
    f.slowMul = 0.7;
    if (f.lavaTick <= 0) {
      f.lavaTick = 0.5;
      host.damage(f, 6, credit(host, f), f.p.body.x, f.p.body.y, true);
    }
  } else if (tile === Tile.Chasm) {
    host.damage(f, 999, credit(host, f), f.p.body.x, f.p.body.y, true);
    return;
  } else if (tile === Tile.Spike) {
    const phase = host.time % (SPIKE_UP_TIME + SPIKE_DOWN_TIME);
    if (phase < SPIKE_UP_TIME && f.spikeCd <= 0) {
      f.spikeCd = 0.6;
      host.damage(f, SPIKE_DAMAGE, credit(host, f), f.p.body.x, f.p.body.y, true);
    }
  } else if (tile === Tile.Pad && f.padCd <= 0) {
    f.padCd = 0.4;
    const speed = Math.hypot(f.p.body.vx, f.p.body.vy);
    const angle = speed > 20 ? Math.atan2(f.p.body.vy, f.p.body.vx) : f.p.aim;
    f.p.body.vx = Math.cos(angle) * PAD_LAUNCH_SPEED;
    f.p.body.vy = Math.sin(angle) * PAD_LAUNCH_SPEED;
    host.emit(EV.Dash, f.p.body.x, f.p.body.y, angle, f.p.id, 0);
  } else if (tile === Tile.Teleport) {
    f.teleportHold += dt;
    if (f.teleportHold >= TELEPORT_CHANNEL) {
      f.teleportHold = 0;
      const points: { x: number; y: number }[] = [];
      for (let y = 0; y < map.height; y++) {
        for (let x = 0; x < map.width; x++) {
          if (map.tiles[y * map.width + x] !== Tile.Teleport) continue;
          points.push({ x: x * TILE_SIZE + 16, y: y * TILE_SIZE + 16 });
        }
      }
      const target = points
        .slice()
        .sort(
          (a, b) =>
            Math.hypot(b.x - f.p.body.x, b.y - f.p.body.y) -
            Math.hypot(a.x - f.p.body.x, a.y - f.p.body.y),
        )[0];
      if (target) {
        f.p.body.x = target.x;
        f.p.body.y = target.y + 26;
        host.emit(EV.Respawn, target.x, target.y, 0, f.p.id, 0);
      }
    }
  } else {
    f.teleportHold = 0;
  }
}

function credit(host: ArenaHost, f: Fighter): number {
  if (host.time - f.lastHitAt <= 5) return f.lastHitBy;
  return 0;
}

export function stepInvaders(host: ArenaHost, dt: number): void {
  for (let i = host.invaders.length - 1; i >= 0; i--) {
    const inv = host.invaders[i]!;
    if (inv.hp <= 0) {
      host.invaders.splice(i, 1);
      continue;
    }
    let target: Fighter | null = null;
    let best = 1e9;
    for (const f of host.fighters) {
      if (!f.alive || f.out) continue;
      const d = Math.hypot(f.p.body.x - inv.x, f.p.body.y - inv.y);
      if (d < best) {
        best = d;
        target = f;
      }
    }
    if (!target) continue;
    inv.targetId = target.p.id;
    const dx = target.p.body.x - inv.x;
    const dy = target.p.body.y - inv.y;
    const len = Math.hypot(dx, dy) || 1;
    const step = 105 * dt;
    const pos = { x: inv.x, y: inv.y };
    moveCircle(pos, (dx / len) * step, (dy / len) * step, host.collision.canOccupy);
    inv.x = pos.x;
    inv.y = pos.y;
    if (len < 26) host.damage(target, 12 * dt, 0, inv.x, inv.y, true);
  }
}

export function pulseAll(host: ArenaHost, damage: number): void {
  for (const f of host.fighters) {
    if (!f.alive || f.out) continue;
    host.damage(f, damage, 0, f.p.body.x, f.p.body.y, true);
  }
  host.emit(EV.Pulse, 0, 0, damage, 0, 0);
}
