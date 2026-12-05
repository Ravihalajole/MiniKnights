import { TILE_SIZE, makeBody, skillStats, type MapCollision, type MapDef } from '@shared';
import type { PlayerEnt } from '../state';
import type { Fighter, PropState } from './types';

export function makeFighter(p: PlayerEnt): Fighter {
  const maxHp = skillStats(p.skill).maxHp;
  p.maxHp = maxHp;
  p.hp = maxHp;
  return {
    p,
    score: 0,
    perks: new Map(),
    alive: true,
    out: false,
    elim: 0,
    shield: 0,
    ready: false,
    awaitInputUntil: 0,
    fireHeldUntil: 0,
    weaponId: 'pistol',
    ammo: 12,
    reload: 0,
    fireCd: 0,
    lastHitBy: 0,
    lastHitAt: -99,
    revealUntil: 0,
    shoveBy: 0,
    shoveAt: -99,
    secondWindUsed: false,
    vampHeal: 0,
    maxHp,
    kills: 0,
    deaths: 0,
    slowUntil: 0,
    slowMul: 1,
    lavaTick: 0,
    spikeCd: 0,
    chasmCd: 0,
    padCd: 0,
    teleportHold: 0,
    faunaCd: 0,
    history: [],
  };
}

export function resetProps(map: MapDef): PropState[] {
  return map.props
    .filter((p) => p.kind === 'crate' || p.kind === 'barrel' || p.kind === 'pillar' || p.kind === 'dummy')
    .map((p) => ({
      id: p.id,
      kind: p.kind,
      x: p.x,
      y: p.y,
      w: p.w,
      h: p.h,
      hp: p.hp ?? 30,
      maxHp: p.hp ?? 30,
      dead: false,
    }));
}

/** Picks a spawn by slot, rotated each round, always on walkable floor. */
export function spawnPoint(
  map: MapDef,
  collision: MapCollision,
  slot: number,
  round: number,
): { x: number; y: number } {
  const spawns = map.spawns;
  if (spawns.length === 0) return { x: 8 * TILE_SIZE, y: 8 * TILE_SIZE };
  for (let i = 0; i < spawns.length; i++) {
    const s = spawns[(slot + round - 1 + i) % spawns.length]!;
    if (collision.canOccupy(s.x, s.y)) return { x: s.x, y: s.y };
  }
  return { x: spawns[0]!.x, y: spawns[0]!.y };
}

export function resetBody(f: Fighter, spawn: { x: number; y: number }): void {
  f.p.body = makeBody(spawn.x, spawn.y);
  f.p.aim = 0;
  f.p.hp = f.maxHp;
  f.p.alive = true;
  f.p.firing = false;
  f.p.input = null;
  f.p.reloadTimer = 0;
  f.p.fireCd = 0;
  f.p.ammo = 12;
  f.alive = true;
  f.elim = 0;
  f.shield = 0;
  f.ready = false;
  f.awaitInputUntil = 0;
  f.fireHeldUntil = 0;
  f.weaponId = 'pistol';
  f.ammo = 12;
  f.reload = 0;
  f.fireCd = 0;
  f.secondWindUsed = false;
  f.vampHeal = 0;
  f.lastHitBy = 0;
  f.lastHitAt = -99;
  f.revealUntil = 0;
  f.shoveBy = 0;
  f.shoveAt = -99;
  f.slowUntil = 0;
  f.slowMul = 1;
  f.lavaTick = 0;
  f.spikeCd = 0;
  f.chasmCd = 0;
  f.padCd = 0;
  f.teleportHold = 0;
  f.faunaCd = 0;
  f.history = [];
}
