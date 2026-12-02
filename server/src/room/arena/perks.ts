import {
  FALLBACK_PERK,
  PERKS,
  PERK_LIST,
  Rng,
  skillStats,
  type PerkDef,
  type Rarity,
} from '@shared';
import type { Fighter } from './types';

const RARITY_WEIGHT: Record<Rarity, number> = { common: 60, rare: 30, epic: 10 };

export function perkCount(f: Fighter, id: string): number {
  return f.perks.get(id) ?? 0;
}

export function hasPerk(f: Fighter, id: string): boolean {
  return perkCount(f, id) > 0;
}

/** Base class HP, then Juggernaut / Vitality, then Glass Cannon's penalty. */
export function recomputeMaxHp(f: Fighter): void {
  const before = f.maxHp;
  let max = skillStats(f.p.skill).maxHp;
  max += 35 * perkCount(f, 'juggernaut');
  max += 10 * perkCount(f, 'vitality');
  if (hasPerk(f, 'glass_cannon')) max = Math.floor(max * 0.75);
  f.maxHp = Math.max(1, max);
  f.p.maxHp = f.maxHp;
  if (f.maxHp > before) f.p.hp += f.maxHp - before;
  f.p.hp = Math.min(f.p.hp, f.maxHp);
}

/** Applies one pick and keeps derived stats in sync. Returns false at the cap. */
export function applyPerk(f: Fighter, id: string): boolean {
  const def: PerkDef | null = PERKS[id] ?? (id === FALLBACK_PERK.id ? FALLBACK_PERK : null);
  if (!def) return false;
  if (perkCount(f, id) >= def.maxStacks) return false;
  f.perks.set(id, perkCount(f, id) + 1);
  if (id === 'second_wind') f.secondWindUsed = false;
  recomputeMaxHp(f);
  return true;
}

export function speedOf(f: Fighter): number {
  let speed = skillStats(f.p.skill).speed;
  speed *= 1 + 0.12 * perkCount(f, 'quick_feet');
  speed *= 1 - 0.08 * perkCount(f, 'juggernaut');
  if (hasPerk(f, 'berserker') && f.p.hp < f.maxHp * 0.4) speed *= 1.15;
  return speed;
}

export function damageMul(f: Fighter): number {
  return 1 + 0.3 * perkCount(f, 'glass_cannon');
}

export function knockbackDealt(f: Fighter): number {
  return 1 + 0.8 * perkCount(f, 'giant_knockback');
}

export function knockbackTaken(f: Fighter): number {
  return Math.max(0.2, 1 - 0.1 * perkCount(f, 'giant_knockback'));
}

export function fireRateMul(f: Fighter): number {
  return hasPerk(f, 'berserker') && f.p.hp < f.maxHp * 0.4 ? 1.25 : 1;
}

export function dashCdMul(f: Fighter): number {
  return Math.max(0.35, 1 - 0.2 * perkCount(f, 'quick_feet'));
}

/** Perks still available to this fighter, weighted by rarity. */
export function draftPool(f: Fighter): PerkDef[] {
  return PERK_LIST.filter((p) => perkCount(f, p.id) < p.maxStacks);
}

export function draftOptions(f: Fighter, rng: Rng, count = 3): PerkDef[] {
  const pool = draftPool(f);
  const bag: PerkDef[] = [];
  for (const perk of pool) {
    const weight = RARITY_WEIGHT[perk.rarity];
    for (let i = 0; i < weight; i++) bag.push(perk);
  }
  const picked: PerkDef[] = [];
  const seen = new Set<string>();
  let guard = 0;
  while (picked.length < count && bag.length > 0 && guard++ < 400) {
    const perk = rng.pick(bag);
    if (seen.has(perk.id)) continue;
    seen.add(perk.id);
    picked.push(perk);
  }
  while (picked.length < count) picked.push(FALLBACK_PERK);
  return picked;
}
