import type { WeaponDef } from './types';

/**
 * All 14 launch weapons. Values are the single source of truth for client and
 * (Phase 3+) server. Keep balance changes here, never in scene code.
 */
export const WEAPONS: Record<string, WeaponDef> = {
  pistol: {
    id: 'pistol', name: 'Rusty Pistol', rarity: 'common', damage: 12, fireRate: 4,
    mag: 12, reloadTime: 1.1, spread: 2, pellets: 1, projectileSpeed: 620, range: 560,
    knockback: 120, auto: false, kind: 'bullet', color: 0xffc94a, glow: 0xffb13b,
  },
  wrench_shotgun: {
    id: 'wrench_shotgun', name: 'Wrench Shotgun', rarity: 'common', damage: 7, fireRate: 1.3,
    mag: 6, reloadTime: 1.6, spread: 22, pellets: 6, projectileSpeed: 560, range: 330,
    knockback: 260, auto: false, kind: 'pellet', color: 0xffb13b, glow: 0xff7a2f,
  },
  hornet_smg: {
    id: 'hornet_smg', name: 'Hornet SMG', rarity: 'common', damage: 6, fireRate: 11,
    mag: 40, reloadTime: 1.5, spread: 7, pellets: 1, projectileSpeed: 680, range: 480,
    knockback: 60, auto: true, kind: 'bullet', color: 0xffc94a, glow: 0xffb13b, moveMul: 0.9,
  },
  trident: {
    id: 'trident', name: 'Trident Burst Rifle', rarity: 'rare', damage: 11, fireRate: 2.2,
    mag: 24, reloadTime: 1.4, spread: 3, pellets: 1, projectileSpeed: 720, range: 560,
    knockback: 100, auto: false, kind: 'bullet', color: 0x7fe3ff, glow: 0x4fa3ff,
    burst: 3, burstDelay: 0.06,
  },
  arcane_staff: {
    id: 'arcane_staff', name: 'Arcane Staff', rarity: 'rare', damage: 16, fireRate: 2.6,
    mag: 10, reloadTime: 1.3, spread: 0, pellets: 1, projectileSpeed: 430, range: 520,
    knockback: 140, auto: false, kind: 'arcane', color: 0xb36bff, glow: 0xb36bff,
    homing: 1.6, pierce: 1,
  },
  frost_wand: {
    id: 'frost_wand', name: 'Frost Wand', rarity: 'rare', damage: 9, fireRate: 3.2,
    mag: 14, reloadTime: 1.2, spread: 2, pellets: 1, projectileSpeed: 520, range: 480,
    knockback: 80, auto: false, kind: 'bullet', color: 0x7fe3ff, glow: 0x7fe3ff,
  },
  crossbow: {
    id: 'crossbow', name: 'Piercer Crossbow', rarity: 'rare', damage: 34, fireRate: 1.1,
    mag: 8, reloadTime: 1.7, spread: 0, pellets: 1, projectileSpeed: 900, range: 700,
    knockback: 200, auto: false, kind: 'bullet', color: 0xd7dee8, glow: 0x9aa8bc, pierce: 3,
  },
  scatter_shotgun: {
    id: 'scatter_shotgun', name: 'Scatter Shotgun', rarity: 'epic', damage: 9, fireRate: 1.15,
    mag: 8, reloadTime: 1.9, spread: 30, pellets: 8, projectileSpeed: 600, range: 320,
    knockback: 340, auto: false, kind: 'pellet', color: 0xff7a2f, glow: 0xff3d1f,
  },
  sawblade: {
    id: 'sawblade', name: 'Bouncing Sawblade', rarity: 'epic', damage: 18, fireRate: 1.8,
    mag: 6, reloadTime: 1.8, spread: 0, pellets: 1, projectileSpeed: 480, range: 700,
    knockback: 160, auto: false, kind: 'saw', color: 0x9aa8bc, glow: 0xffc94a,
    bounce: 4, pierce: 1,
  },
  plasma_grenades: {
    id: 'plasma_grenades', name: 'Plasma Grenades', rarity: 'epic', damage: 30, fireRate: 1,
    mag: 4, reloadTime: 2, spread: 2, pellets: 1, projectileSpeed: 380, range: 520,
    knockback: 220, auto: false, kind: 'grenade', color: 0xb36bff, glow: 0x7fe3ff,
    explodeRadius: 80,
  },
  laser_beam: {
    id: 'laser_beam', name: 'Laser Beam', rarity: 'epic', damage: 22, fireRate: 6,
    mag: 100, reloadTime: 2.4, spread: 0, pellets: 1, projectileSpeed: 1600, range: 760,
    knockback: 40, auto: true, kind: 'laser', color: 0xff3d1f, glow: 0xff7a2f,
  },
  grapple: {
    id: 'grapple', name: 'Yoink Grapple', rarity: 'epic', damage: 8, fireRate: 0.8,
    mag: 3, reloadTime: 1.6, spread: 0, pellets: 1, projectileSpeed: 1100, range: 320,
    knockback: 0, auto: false, kind: 'grapple', color: 0x9aa8bc, glow: 0x7fe3ff,
  },
  minigun: {
    id: 'minigun', name: 'Bulwark Minigun', rarity: 'epic', damage: 7, fireRate: 16,
    mag: 120, reloadTime: 2.8, spread: 12, pellets: 1, projectileSpeed: 700, range: 520,
    knockback: 50, auto: true, kind: 'bullet', color: 0xffc94a, glow: 0xffb13b, moveMul: 0.6,
  },
  dragon_breath: {
    id: 'dragon_breath', name: "Dragon's Breath", rarity: 'epic', damage: 22, fireRate: 0.9,
    mag: 5, reloadTime: 2.1, spread: 60, pellets: 7, projectileSpeed: 300, range: 150,
    knockback: 120, auto: false, kind: 'flame', color: 0xff7a2f, glow: 0xff3d1f,
  },
};

export const WEAPON_LIST: WeaponDef[] = Object.values(WEAPONS);

export function getWeapon(id: string): WeaponDef {
  const w = WEAPONS[id];
  if (!w) throw new Error(`Unknown weapon id: ${id}`);
  return w;
}

/** Sandbox starting loadout. */
export const DEFAULT_LOADOUT: [string, string] = ['pistol', 'wrench_shotgun'];
