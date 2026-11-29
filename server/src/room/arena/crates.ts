import { ARENA, EV, POWER_WEAPONS, WEAPONS } from '@shared';
import type { ArenaHost, CrateState, Fighter, WeaponDrop } from './types';

let nextDropId = 9000;

export function makeCrate(center: { x: number; y: number }, rng: ArenaHost['rng']): CrateState {
  return {
    state: 'tell',
    timer: ARENA.crateTellSeconds,
    x: center.x,
    y: center.y,
    mimic: rng.chance(ARENA.mimicChance),
    id: 7001,
  };
}

export function stepCrate(host: ArenaHost, crate: CrateState, dt: number): void {
  crate.timer -= dt;
  if (crate.state === 'tell') {
    if (crate.timer <= 0) {
      crate.state = 'ready';
      crate.timer = ARENA.crateEverySeconds;
      host.emit(EV.Crate, crate.x, crate.y, 1, 0, 0);
    }
    return;
  }
  if (crate.state === 'ready') {
    if (crate.timer <= 0) {
      // The old crate is swept away and a new tell begins.
      crate.state = 'tell';
      crate.timer = ARENA.crateTellSeconds;
      crate.mimic = host.rng.chance(ARENA.mimicChance);
      host.emit(EV.Crate, crate.x, crate.y, 0, 0, 0);
    }
    return;
  }
  if (crate.timer <= 0) {
    crate.state = 'tell';
    crate.timer = ARENA.crateTellSeconds;
    crate.mimic = host.rng.chance(ARENA.mimicChance);
    host.emit(EV.Crate, crate.x, crate.y, 0, 0, 0);
  }
}

function grant(host: ArenaHost, f: Fighter, weaponId: string): void {
  const w = WEAPONS[weaponId];
  if (!w) return;
  f.weaponId = weaponId;
  f.ammo = w.mag;
  f.reload = 0;
  f.fireCd = 0;
  host.emit(EV.Pickup, f.p.body.x, f.p.body.y, 0, f.p.id, 0);
}

function drop(host: ArenaHost, x: number, y: number): string {
  const weaponId = host.rng.pick(POWER_WEAPONS);
  host.weaponDrops.push({ id: nextDropId++, x, y, weaponId, until: host.time + 20 });
  host.emit(EV.CrateBreak, x, y, 1, 0, 0);
  return weaponId;
}

export function touchCrate(host: ArenaHost, crate: CrateState, f: Fighter): boolean {
  if (crate.state !== 'ready' || !f.alive || f.out) return false;
  if (Math.hypot(f.p.body.x - crate.x, f.p.body.y - crate.y) > 34) return false;
  if (crate.mimic) {
    host.damage(f, ARENA.mimicBite, 0, crate.x, crate.y, true);
    drop(host, crate.x, crate.y);
    host.emit(EV.Mimic, crate.x, crate.y, f.p.id, 0, 0);
  } else {
    grant(host, f, host.rng.pick(POWER_WEAPONS));
  }
  crate.state = 'idle';
  crate.timer = ARENA.crateEverySeconds;
  return true;
}

export function touchDrops(host: ArenaHost, drops: WeaponDrop[]): void {
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i]!;
    if (host.time >= d.until) {
      drops.splice(i, 1);
      continue;
    }
    for (const f of host.fighters) {
      if (!f.alive || f.out) continue;
      const range = f.perks.has('ammo_magnet') ? 140 : 26;
      if (Math.hypot(f.p.body.x - d.x, f.p.body.y - d.y) > range) continue;
      grant(host, f, d.weaponId);
      drops.splice(i, 1);
      break;
    }
  }
}
