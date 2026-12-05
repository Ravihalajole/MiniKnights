import type { MapDef } from './types';
import { buildFoundry } from './maps/arena_foundry';
import { buildRuins } from './maps/arena_ruins';
import { buildPark } from './maps/arena_park';

/** Phase 5 PvP rules. Server and client must import these, never duplicate them. */
export const ARENA = {
  /** Round wins needed to take the match. */
  firstTo: 5,
  /** Fight time before Sudden Death. */
  roundSeconds: 60,
  /** READY countdown with spawn shields. */
  introSeconds: 3,
  /**
   * Longest the countdown will wait for a client that has not sent input yet.
   * A phone still loading the arena sends nothing, and starting the fight
   * without it means it drops in after the shields are gone.
   */
  introWaitSeconds: 8,
  /** Result banner before the draft / next round. */
  resultSeconds: 2.5,
  /** Per-tier perk pick time. */
  draftSeconds: 12,
  spawnShieldSeconds: 3,

  /** One power crate at the centre, announced 2 s early. */
  crateEverySeconds: 15,
  crateTellSeconds: 2,
  mimicChance: 0.12,
  mimicBite: 30,
  mimicShockRadius: 90,
  crateWeaponMinRarity: 'epic',

  /** Final-kill presentation: server freezes inputs, clients slow the clock. */
  slowmoSeconds: 1.2,
  slowmoScale: 0.25,
  slowmoZoom: 1.35,

  /** Dash shove and wall slam. */
  dashShove: 420,
  wallSlamDamage: 6,
  wallSlamWindow: 0.45,

  /** Sudden Death schedule, measured from the start of the fight. */
  suddenStartSeconds: 60,
  crumbleRingSeconds: 2,
  crumbleRings: 3,
  monsterSeconds: 75,
  pulseSeconds: 110,
  pulseEverySeconds: 5,
  pulseDamage: 10,

  /** Environmental kill credit window. */
  creditWindowSeconds: 5,
} as const;

export const ARENA_IDS = ['foundry', 'ruins', 'park'] as const;
export type ArenaId = (typeof ARENA_IDS)[number];

export function isArenaId(raw: unknown): raw is ArenaId {
  return raw === 'foundry' || raw === 'ruins' || raw === 'park';
}

/** Builds a fresh arena map; the server mutates its own copy during Sudden Death. */
export function buildArena(id: string): MapDef {
  if (id === 'park') return buildPark();
  return id === 'ruins' ? buildRuins() : buildFoundry();
}

export const ARENA_NAMES: Record<ArenaId, string> = {
  foundry: 'THE FOUNDRY',
  ruins: 'OVERGROWN RUINS',
  park: 'THE PARK',
};

/** Power-crate pedestal in world pixels. */
export const ARENA_CENTER: Record<ArenaId, { x: number; y: number }> = {
  foundry: { x: 24 * 32, y: 18 * 32 },
  ruins: { x: 24 * 32, y: 18 * 32 },
  park: { x: 24 * 32, y: 18 * 32 },
};

/** Crates and mimics only drop the top tier so the pickup always feels worth it. */
export const POWER_WEAPONS = [
  'scatter_shotgun',
  'sawblade',
  'plasma_grenades',
  'laser_beam',
  'minigun',
  'dragon_breath',
] as const;

export type PowerWeaponId = (typeof POWER_WEAPONS)[number];

/** Stable wire index for a dropped weapon (client renders the same id). */
export function powerWeaponIndex(id: string): number {
  const i = POWER_WEAPONS.indexOf(id as PowerWeaponId);
  return i >= 0 ? i : 0;
}

export function powerWeaponAt(index: number): PowerWeaponId {
  return POWER_WEAPONS[((index % POWER_WEAPONS.length) + POWER_WEAPONS.length) % POWER_WEAPONS.length]!;
}
