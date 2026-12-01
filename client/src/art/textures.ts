import Phaser from 'phaser';
import { WEAPON_LIST } from '@shared';
import { DIRS, FRAMES, STATES, generateMuzzleTexture, generatePlayerTextures, generateWeaponTextures, playerKey, weaponKey } from './sprites';
import { generateTileTextures } from './tiles';
import { generatePropTextures } from './props';
import { generateFxTextures } from './fx';
import { generateEnemyTextures } from './enemies';
import { TOUCH_ICON_KEYS, generateIconTextures } from './icons';
import { KNIGHT_SHEET_KEY, KNIGHT_SIDE_KEY } from './player/bitmap';

export interface AssetAudit {
  total: number;
  missing: string[];
}

export function requiredKeys(): string[] {
  const keys: string[] = [KNIGHT_SHEET_KEY, KNIGHT_SIDE_KEY];
  for (const classId of ['knight', 'wizard', 'rogue', 'engineer'] as const) {
    for (const dir of DIRS) {
      for (const state of STATES) {
        for (let i = 0; i < FRAMES[state]; i++) keys.push(playerKey(classId, dir, state, i));
      }
    }
  }
  keys.push('shadow', 'fx_muzzle');
  for (const w of WEAPON_LIST) keys.push(weaponKey(w.id));

  keys.push(
    'tile_floor_0', 'tile_floor_1', 'tile_floor_2',
    'tile_wall_0', 'tile_wall_1', 'tile_wall_2',
    'tile_lava_0', 'tile_lava_1', 'tile_chasm',
    'tile_bush_0', 'tile_bush_1', 'tile_spike_0', 'tile_spike_1',
    'tile_pad', 'tile_teleport_0', 'tile_teleport_1', 'tile_door',
    'tile_wall_shade', 'tile_wall_shade_side',
    'crate_0', 'crate_1', 'crate_2',
    'barrel_0', 'barrel_1',
    'pillar_0', 'pillar_1', 'pillar_2',
    'dummy', 'torch_0', 'torch_1',
    'pickup_health', 'pickup_ammo', 'pickup_gold', 'chest',
    'fx_glow', 'fx_flash', 'fx_spark', 'fx_pixel', 'fx_smoke', 'fx_ring',
    'fx_casing', 'fx_shadow', 'fx_dot', 'fx_bullet', 'fx_vignette',
    'enemy_slime', 'enemy_turret', 'enemy_charger', 'enemy_archer', 'enemy_bomber',
    'enemy_shielder', 'enemy_summoner', 'boss_warden', 'boss_core', 'shrine', 'rubble',
  );
  keys.push(...TOUCH_ICON_KEYS);
  return keys;
}

export function generateAllTextures(scene: Phaser.Scene): AssetAudit {
  const t0 = performance.now();
  generateTileTextures(scene);
  generatePropTextures(scene);
  generatePlayerTextures(scene);
  generateWeaponTextures(scene, WEAPON_LIST);
  generateMuzzleTexture(scene);
  generateFxTextures(scene);
  generateEnemyTextures(scene);
  generateIconTextures(scene);

  const keys = requiredKeys();
  const missing = keys.filter((k) => !scene.textures.exists(k));
  const ms = Math.round(performance.now() - t0);
  if (missing.length) console.error('[MK] missing textures', missing);
  else console.log(`[MK] generated ${keys.length} textures in ${ms} ms`);
  return { total: keys.length, missing };
}
