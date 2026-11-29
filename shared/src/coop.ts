import { Rng } from './rng';
import { WEAPON_LIST } from './weapons';
import type { WeaponDef } from './types';

/** Co-op tuning shared by the server, client HUD and the bestiary. */

export type EnemyType =
  | 'slime'
  | 'turret'
  | 'charger'
  | 'archer'
  | 'bomber'
  | 'shielder'
  | 'summoner';

export interface EnemyDef {
  id: EnemyType;
  name: string;
  hp: number;
  speed: number;
  damage: number;
  radius: number;
  cost: number;
  color: number;
  tell: string;
  counter: string;
  floor: number;
}

export const ENEMY_DEFS: Record<EnemyType, EnemyDef> = {
  slime: {
    id: 'slime', name: 'Slime', hp: 30, speed: 70, damage: 8, radius: 12, cost: 1,
    color: 0x46a86b, tell: 'Squash, then hop', counter: 'Step aside and shoot the landing', floor: 1,
  },
  turret: {
    id: 'turret', name: 'Turret', hp: 45, speed: 0, damage: 9, radius: 13, cost: 1.5,
    color: 0xe0445c, tell: 'Red eye charges 0.4 s', counter: 'Break line of sight or strafe', floor: 1,
  },
  charger: {
    id: 'charger', name: 'Charger', hp: 55, speed: 220, damage: 18, radius: 14, cost: 2,
    color: 0xffb13b, tell: 'Paw scrape + dust', counter: 'Sidestep; it stuns on walls', floor: 1,
  },
  archer: {
    id: 'archer', name: 'Archer', hp: 40, speed: 90, damage: 12, radius: 12, cost: 2,
    color: 0x7fe3ff, tell: 'Bow creak + laser dot', counter: 'Close the gap while it reloads', floor: 2,
  },
  bomber: {
    id: 'bomber', name: 'Bomber', hp: 35, speed: 110, damage: 30, radius: 12, cost: 1.5,
    color: 0xff3d1f, tell: 'Fuse beeps faster', counter: 'Kill it at range', floor: 2,
  },
  shielder: {
    id: 'shielder', name: 'Shielder', hp: 70, speed: 80, damage: 14, radius: 14, cost: 2.5,
    color: 0x9aa8bc, tell: 'Shield glint', counter: 'Flank it; the front blocks 80%', floor: 2,
  },
  summoner: {
    id: 'summoner', name: 'Summoner', hp: 50, speed: 60, damage: 0, radius: 13, cost: 3,
    color: 0xb36bff, tell: 'Rune circle', counter: 'Interrupt the channel or teleport chase', floor: 3,
  },
};

export const ENEMY_LIST: EnemyType[] = [
  'slime', 'turret', 'charger', 'archer', 'bomber', 'shielder', 'summoner',
];

export const PICKUP = { Health: 1, Ammo: 2, Gold: 3 } as const;
export type PickupKind = (typeof PICKUP)[keyof typeof PICKUP];

export interface BlessingDef {
  id: string;
  name: string;
  desc: string;
  color: number;
}

export const BLESSINGS: BlessingDef[] = [
  { id: 'power', name: 'IRON VERSE', desc: '+20% weapon damage for this floor', color: 0xff7a2f },
  { id: 'swift', name: 'QUICK PSALM', desc: '+12% move speed, +15% reload speed', color: 0x7fe3ff },
  { id: 'vigor', name: 'DEEP BREATH', desc: '+25 max HP, heal 25 now', color: 0x46a86b },
];

export function blessingById(id: string): BlessingDef | null {
  return BLESSINGS.find((b) => b.id === id) ?? null;
}

/** Enemy HP scales with the party size (GDD §2.1). */
export function hpScale(players: number): number {
  return 1 + 0.35 * (Math.max(1, players) - 1);
}

/** Revive hold time grows with the party size. */
export function reviveHold(players: number): number {
  return 2.5 + 0.5 * (Math.max(1, players) - 1);
}

/** Extra enemies per wave per extra player. */
export function countBonus(players: number): number {
  return Math.max(0, players - 1);
}

export function wavesForRoom(roomType: string, rng: Rng): number {
  if (roomType === 'gauntlet') return 4;
  if (roomType === 'combat') return 2 + (rng.int(0, 1) === 1 ? 1 : 0);
  return 0;
}

/** Budget grows with floor, wave index and party size. */
export function waveBudget(floor: number, wave: number, players: number): number {
  return 4 + floor * 1.5 + wave * 2 + countBonus(players) * 2;
}

function poolFor(floor: number): EnemyType[] {
  return ENEMY_LIST.filter((id) => ENEMY_DEFS[id].floor <= floor);
}

/**
 * Deterministic composition for one wave. Same seed, floor, room and wave
 * produce the same list on the server and in tests.
 */
export function composeWave(
  seed: number,
  floor: number,
  roomId: number,
  wave: number,
  players: number,
): EnemyType[] {
  const rng = new Rng((seed ^ (floor * 7919) ^ (roomId * 104729) ^ (wave * 15485863)) >>> 0);
  let budget = waveBudget(floor, wave, players);
  const pool = poolFor(floor);
  const out: EnemyType[] = [];
  // Every wave opens with a cheap body so the room is never empty-looking.
  out.push(rng.pick(pool));
  budget -= ENEMY_DEFS[out[0] as EnemyType].cost;
  let guard = 0;
  while (budget > 0 && guard++ < 40) {
    const affordable = pool.filter((id) => ENEMY_DEFS[id].cost <= budget + 0.01);
    if (affordable.length === 0) break;
    const pick = rng.pick(affordable);
    out.push(pick);
    budget -= ENEMY_DEFS[pick].cost;
  }
  // Summoners are rare: at most one per wave, and only from floor 3.
  if (floor >= 3 && rng.float() < 0.35 && !out.includes('summoner')) out.push('summoner');
  return out;
}

export function weaponChoices(seed: number, count = 3): WeaponDef[] {
  const rng = new Rng(seed >>> 0);
  const pool = WEAPON_LIST.filter((w) => w.id !== 'pistol');
  const out: WeaponDef[] = [];
  const used = new Set<string>();
  let guard = 0;
  while (out.length < count && guard++ < 60) {
    const w = rng.pick(pool);
    if (used.has(w.id)) continue;
    used.add(w.id);
    out.push(w);
  }
  return out;
}

export const BOSS = {
  id: 9000,
  name: 'HOLLOW WARDEN',
  baseHp: 900,
  speed: 90,
  radius: 44,
  slamRadius: 140,
  slamDamage: 25,
  throwDamage: 20,
  laserDamage: 15,
  summonEvery: 12,
  laserEvery: 9,
  lavaEvery: 6,
  shieldAt: 0.1,
  shieldTime: 6,
  phases: [0.66, 0.33],
} as const;

export function bossHp(players: number): number {
  return Math.round(BOSS.baseHp * hpScale(players));
}
