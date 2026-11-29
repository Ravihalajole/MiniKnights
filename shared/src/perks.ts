import type { Rarity } from './types';

export interface PerkDef {
  id: string;
  name: string;
  rarity: Rarity;
  effect: string;
  /** Server applies these flags; the client only renders icons. */
  maxStacks: number;
}

/**
 * The 16-perk PvP pool. Stacking caps are part of the rules: a perk is only
 * offered again while its owner is below `maxStacks`.
 */
export const PERKS: Record<string, PerkDef> = {
  bouncing_bullets: { id: 'bouncing_bullets', name: 'Bouncing Bullets', rarity: 'common', effect: 'Projectiles bounce once off walls.', maxStacks: 1 },
  fire_dash: { id: 'fire_dash', name: 'Fire Dash Trail', rarity: 'common', effect: 'Dash leaves a burning trail (12 dmg).', maxStacks: 2 },
  death_grenade: { id: 'death_grenade', name: 'Drop Grenade on Death', rarity: 'common', effect: 'Drop a live grenade when eliminated (45 dmg).', maxStacks: 2 },
  vampiric: { id: 'vampiric', name: 'Vampiric Hits', rarity: 'rare', effect: 'Heal 1.5 HP per bullet hit (max 6/s).', maxStacks: 3 },
  giant_knockback: { id: 'giant_knockback', name: 'Giant Knockback', rarity: 'common', effect: '+80% knockback dealt, -10% taken.', maxStacks: 2 },
  glass_cannon: { id: 'glass_cannon', name: 'Glass Cannon', rarity: 'rare', effect: '+30% damage, -25% max HP.', maxStacks: 1 },
  quick_feet: { id: 'quick_feet', name: 'Quick Feet', rarity: 'common', effect: '+12% move speed, -20% dash cooldown.', maxStacks: 3 },
  ricochet: { id: 'ricochet', name: 'Ricochet Rounds', rarity: 'rare', effect: 'Missed bullets ricochet toward the nearest enemy.', maxStacks: 1 },
  second_wind: { id: 'second_wind', name: 'Second Wind', rarity: 'epic', effect: 'Survive one lethal hit per round at 1 HP.', maxStacks: 1 },
  ammo_magnet: { id: 'ammo_magnet', name: 'Ammo Magnet', rarity: 'common', effect: 'Auto-collect pickups within 140 px.', maxStacks: 1 },
  bullet_time: { id: 'bullet_time', name: 'Bullet Time', rarity: 'epic', effect: 'Slow enemies for 0.4 s after your dash.', maxStacks: 2 },
  thorns: { id: 'thorns', name: 'Thorns', rarity: 'rare', effect: 'Reflect 30% of contact damage.', maxStacks: 3 },
  juggernaut: { id: 'juggernaut', name: 'Juggernaut', rarity: 'rare', effect: '+35 max HP, -8% speed.', maxStacks: 2 },
  phase_shift: { id: 'phase_shift', name: 'Phase Shift', rarity: 'epic', effect: 'Dash phases through one wall tile.', maxStacks: 1 },
  lucky_shells: { id: 'lucky_shells', name: 'Lucky Shells', rarity: 'common', effect: '15% chance for double damage.', maxStacks: 3 },
  berserker: { id: 'berserker', name: 'Berserker', rarity: 'rare', effect: 'Below 40% HP: +25% fire rate, +15% speed.', maxStacks: 1 },
};

export const PERK_LIST: PerkDef[] = Object.values(PERKS);

/** Pool-exhaustion fallback: a simple stat perk that always has room. */
export const FALLBACK_PERK: PerkDef = {
  id: 'vitality',
  name: 'Vitality',
  rarity: 'common',
  effect: '+10 max HP (pool exhausted).',
  maxStacks: 99,
};

export function perkDef(id: string): PerkDef | null {
  return PERKS[id] ?? (id === FALLBACK_PERK.id ? FALLBACK_PERK : null);
}

export function perkRarityColor(rarity: Rarity): number {
  if (rarity === 'epic') return 0xb36bff;
  if (rarity === 'rare') return 0x4fa3ff;
  return 0xd7dee8;
}
