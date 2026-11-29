/** Shared types used by the offline sandbox and (from Phase 3) the network protocol. */

export interface Vec2 {
  x: number;
  y: number;
}

export const Tile = {
  Floor: 0,
  Wall: 1,
  Lava: 2,
  Chasm: 3,
  Bush: 4,
  Spike: 5,
  Pad: 6,
  Teleport: 7,
  Door: 8,
  Crumble: 9,
} as const;

export type TileId = (typeof Tile)[keyof typeof Tile];

export type PropKind =
  | 'crate'
  | 'barrel'
  | 'pillar'
  | 'dummy'
  | 'torch'
  | 'health'
  | 'ammo'
  | 'gold'
  | 'chest'
  | 'shrine';

export interface PropDef {
  id: number;
  kind: PropKind;
  /** Top-left position in world pixels. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Damageable props only. */
  hp?: number;
  solid?: boolean;
  /** Torch light radius, teleporter link, pad direction, etc. */
  meta?: Record<string, number | string | boolean>;
}

export type ThemeId = 'foundry' | 'ruins' | 'keep' | 'ember' | 'frozen';

export interface MapDef {
  id: string;
  name: string;
  width: number;
  height: number;
  tileSize: number;
  tiles: Uint8Array;
  props: PropDef[];
  spawns: Vec2[];
  theme: ThemeId;
  seed?: number;
}

export type ClassId = 'knight' | 'wizard' | 'rogue' | 'engineer';

export interface ClassDef {
  id: ClassId;
  name: string;
  role: string;
  color: number;
  accent: number;
  speed: number;
  maxHp: number;
  passive: string;
  skill: string;
}

export type Rarity = 'common' | 'rare' | 'epic';

export type ProjectileKind =
  | 'bullet'
  | 'pellet'
  | 'arcane'
  | 'saw'
  | 'grenade'
  | 'laser'
  | 'flame'
  | 'grapple';

export interface WeaponDef {
  id: string;
  name: string;
  rarity: Rarity;
  damage: number;
  /** Shots per second. */
  fireRate: number;
  mag: number;
  reloadTime: number;
  /** Total spread cone in degrees. */
  spread: number;
  pellets: number;
  projectileSpeed: number;
  range: number;
  knockback: number;
  auto: boolean;
  kind: ProjectileKind;
  color: number;
  glow: number;
  pierce?: number;
  bounce?: number;
  homing?: number;
  explodeRadius?: number;
  burst?: number;
  burstDelay?: number;
  /** Movement speed multiplier while firing (1 = no penalty). */
  moveMul?: number;
}

export interface BodyState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dashTime: number;
  dashCd: number;
  iframe: number;
  dashDirX: number;
  dashDirY: number;
}

export interface MoveInput {
  mx: number;
  my: number;
  dash: boolean;
}

export interface MoveResult {
  dashStarted: boolean;
  blockedX: boolean;
  blockedY: boolean;
}

export interface PropRuntime {
  def: PropDef;
  hp: number;
  maxHp: number;
  dead: boolean;
  /** Damage state 0..2 for crates/pillars. */
  damageState: number;
}
