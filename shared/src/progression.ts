/** Experience curve shared by the profile UI and its tests. */

export const MAX_LEVEL = 20;

/** XP needed to advance from `level` to `level + 1`. */
export function xpForNext(level: number): number {
  const l = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
  return 100 + (l - 1) * 80;
}

export interface LevelInfo {
  level: number;
  /** XP earned inside the current level. */
  into: number;
  /** XP required to finish the current level. */
  need: number;
  /** 0..1 progress to the next level. */
  progress: number;
}

export function levelInfo(totalXp: number): LevelInfo {
  let xp = Math.max(0, Math.floor(Number.isFinite(totalXp) ? totalXp : 0));
  let level = 1;
  while (level < MAX_LEVEL) {
    const need = xpForNext(level);
    if (xp < need) return { level, into: xp, need, progress: need > 0 ? xp / need : 1 };
    xp -= need;
    level++;
  }
  return { level: MAX_LEVEL, into: 0, need: 0, progress: 1 };
}

/** Total XP required to reach `level` (1-based). */
export function xpForLevel(level: number): number {
  const target = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
  let total = 0;
  for (let l = 1; l < target; l++) total += xpForNext(l);
  return total;
}

export interface MatchXpInput {
  mode: 'pvp' | 'coop';
  won: boolean;
  kills: number;
  floors: number;
}

/** XP for one finished online match, capped so a single run cannot skip tiers. */
export function matchXp(input: MatchXpInput): number {
  const kills = Math.max(0, Math.min(60, Math.floor(input.kills || 0)));
  const floors = Math.max(0, Math.min(20, Math.floor(input.floors || 0)));
  const base = 20;
  const earned = input.mode === 'pvp' ? kills * 12 + (input.won ? 120 : 0) : floors * 45 + (input.won ? 140 : 0);
  return Math.min(450, base + earned);
}
